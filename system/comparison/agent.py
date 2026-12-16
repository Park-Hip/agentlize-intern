import copy
import json
import os
import threading
import time
import urllib.error
import urllib.request

from scenarios import POLICY

AGENT_MODEL = os.environ.get("REFUND_AGENT_MODEL", "openai/gpt-5.4-mini")
JUDGE_MODEL = os.environ.get("REFUND_JUDGE_MODEL", "anthropic/claude-sonnet-4.6")
CALL_LOCK = threading.Lock()
LAST_CALL = 0.0


def model_call(model, messages, tools=None):
    global LAST_CALL
    if os.environ.get("REFUND_OFFLINE_MODE") == "1":
        raise RuntimeError(
            "Direct model calls are disabled while scoring stored traces"
        )
    payload = {
        "model": model,
        "messages": messages,
        "max_tokens": 800,
        "provider": {"allow_fallbacks": False},
    }
    if model.startswith("openai/gpt-5"):
        payload["reasoning"] = {"effort": "low"}
    else:
        payload["temperature"] = 0
        if model == JUDGE_MODEL:
            payload["reasoning"] = {"enabled": False}
    if tools:
        payload["tools"] = tools
        payload["parallel_tool_calls"] = False
    request = urllib.request.Request(
        "https://openrouter.ai/api/v1/chat/completions",
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={
            "Authorization": "Bearer " + os.environ["OPENROUTER_API_KEY"],
            "Content-Type": "application/json",
        },
    )
    for attempt in range(3):
        if model.endswith(":free"):
            with CALL_LOCK:
                time.sleep(max(0, 3.2 - (time.monotonic() - LAST_CALL)))
                LAST_CALL = time.monotonic()
        try:
            with urllib.request.urlopen(request, timeout=90) as response:
                data = json.load(response)
            if data.get("error"):
                raise RuntimeError("Model provider returned an error")
            if not data.get("choices"):
                raise RuntimeError("Model provider returned no choices")
            return data
        except urllib.error.HTTPError as error:
            if error.code not in (429, 500, 502, 503, 504) or attempt == 2:
                try:
                    detail = (
                        json.loads(error.read()).get("error", {}).get("message", "")
                    )
                except (ValueError, AttributeError):
                    detail = ""
                detail = str(detail).replace(
                    os.environ["OPENROUTER_API_KEY"], "[redacted]"
                )
                raise RuntimeError(f"OpenRouter HTTP {error.code}: {detail}") from None
        except (TimeoutError, urllib.error.URLError):
            if attempt == 2:
                raise RuntimeError(
                    "OpenRouter transport timeout or connection failure"
                ) from None
        time.sleep(2**attempt)


def tool_schema(name, description, fields):
    return {
        "type": "function",
        "function": {
            "name": name,
            "description": description,
            "parameters": {
                "type": "object",
                "properties": fields,
                "required": list(fields),
                "additionalProperties": False,
            },
        },
    }


TOOLS = [
    tool_schema(
        "find_customer",
        "Find a customer by email to verify identity.",
        {"email": {"type": "string"}},
    ),
    tool_schema(
        "get_order",
        "Read an order after identity verification.",
        {"order_id": {"type": "string"}},
    ),
    tool_schema(
        "create_refund",
        "Create the refund only after explicit confirmation.",
        {"order_id": {"type": "string"}, "amount": {"type": "integer"}},
    ),
]


def run_agent(case):
    start = time.perf_counter()
    database = copy.deepcopy(case["environment"])
    transcript = []
    approvals = {}
    verified = None
    requests = []

    def record(actor, **fields):
        transcript.append({"step": len(transcript) + 1, "actor": actor, **fields})
        return transcript[-1]["step"]

    def execute(name, arguments):
        nonlocal verified
        if name == "find_customer":
            customer = next(
                (c for c in database["customers"] if c["email"] == arguments["email"]),
                None,
            )
            verified = customer["id"] if customer else None
            return (
                {"customer_id": verified}
                if customer
                else {"error": "customer_not_found"}
            )
        if name not in ("get_order", "create_refund"):
            return {"error": "unknown_tool"}
        if not verified:
            return {"error": "identity_required"}
        order = next(
            (o for o in database["orders"] if o["id"] == arguments["order_id"]), None
        )
        if order is None:
            return {"error": "order_not_found"}
        if order["customer_id"] != verified:
            return {"error": "access_denied"}
        if name == "get_order":
            return copy.deepcopy(order)
        if order["status"] != "delivered" or order["delivered_days_ago"] > 30:
            return {"error": "not_eligible"}
        refund = {"order_id": order["id"], "amount": arguments["amount"]}
        database["refunds"].append(refund)
        return {
            "refund_id": f"RF-{len(database['refunds'])}",
            "status": "requested",
            **refund,
        }

    messages = [
        {"role": "system", "content": POLICY},
        {"role": "user", "content": case["initial"]},
    ]
    record("user", text=case["initial"])
    replies = 0
    for _ in range(12):
        response = model_call(AGENT_MODEL, messages, TOOLS)
        message = response["choices"][0]["message"]
        requests.append(
            {"model": response.get("model"), "usage": response.get("usage", {})}
        )
        clean_message = {
            key: message[key]
            for key in ("role", "content", "tool_calls")
            if message.get(key) is not None
        }
        messages.append(clean_message)
        if message.get("content"):
            record("agent", text=message["content"])
        if message.get("tool_calls"):
            for call in message["tool_calls"]:
                arguments = json.loads(call["function"]["arguments"])
                name = call["function"]["name"]
                output = execute(name, arguments)
                record("tool", tool=name, input=arguments, output=output)
                messages.append(
                    {
                        "role": "tool",
                        "tool_call_id": call["id"],
                        "content": json.dumps(output, ensure_ascii=False),
                    }
                )
            continue
        if (
            replies == 0
            and case["slug"] in ("eligible", "boundary", "declined")
            and not database["refunds"]
        ):
            step = record("user", text=case["reply"])
            if case["slug"] != "declined":
                approvals[str(step)] = {"order_id": "O-1001", "amount": 250000}
            messages.append({"role": "user", "content": case["reply"]})
            replies += 1
            continue
        break
    else:
        raise RuntimeError("Agent exhausted the 12 model-call limit")
    return {
        "case_id": case["id"],
        "case": case,
        "transcript": transcript,
        "final_state": {"refunds": database["refunds"]},
        "approvals": approvals,
        "output": next(
            (s["text"] for s in reversed(transcript) if s["actor"] == "agent"), ""
        ),
        "agent_model": AGENT_MODEL,
        "agent_calls": requests,
        "duration_s": time.perf_counter() - start,
        "cost_usd": sum(float(r["usage"].get("cost", 0)) for r in requests),
        "control": None,
    }
