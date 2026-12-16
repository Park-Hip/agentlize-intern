import hashlib
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

from scenarios import POLICY, RUBRIC
from store import RefundStore

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
MODEL = "deepseek/deepseek-v4.1-flash"
DENIED_TOOLS = [
    "Read",
    "Glob",
    "Grep",
    "Shell",
    "Edit",
    "Write",
    "WebFetch",
    "WebSearch",
    "agent",
    "run_command",
]


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding="utf-8")


def workspace(path, state=None):
    path.mkdir(parents=True, exist_ok=True)
    if not (path / ".git").exists():
        subprocess.run(
            ["git", "init", "--quiet", str(path)], check=True, capture_output=True
        )
    settings = {
        "permissions": {
            "deny": DENIED_TOOLS,
            "allow": ["mcp__refund__*"] if state else [],
        }
    }
    write_json(path / ".commandcode/settings.json", settings)
    if state:
        write_json(
            path / ".mcp.json",
            {
                "mcpServers": {
                    "refund": {
                        "transport": "stdio",
                        "command": sys.executable,
                        "args": [str(HERE / "refund-mcp.py"), "--state", str(state)],
                        "enabled": True,
                    }
                }
            },
        )
    (path / "AGENTS.md").write_text(
        "Use only the refund MCP tools provided for this simulated task. Do not use subagents, shell, file, web or unrelated MCP tools. Return a final answer after completing the task.\n",
        encoding="utf-8",
    )


def cli(prompt, directory, model=MODEL, max_turns=16):
    if os.environ.get("REFUND_OFFLINE_MODE") == "1":
        raise RuntimeError(
            "Command Code calls are disabled while scoring stored traces"
        )
    executable = shutil.which("commandcode")
    if not executable:
        raise RuntimeError("Command Code CLI is not installed or not on PATH")
    environment = dict(os.environ, PYTHONIOENCODING="utf-8")
    for name in (
        "OPENROUTER_API_KEY",
        "OPENAI_API_KEY",
        "ANTHROPIC_API_KEY",
        "DEEPSEEK_API_KEY",
    ):
        environment.pop(name, None)
    command = [
        executable,
        "--no-auto-update",
        "--no-skills",
        "--no-plugins",
        "--skip-onboarding",
        "--trust",
        "--permission-mode",
        "dont-ask",
        "--model",
        model,
        "--max-turns",
        str(max_turns),
        "--output-format",
        "json",
        "--print",
    ]
    start = time.perf_counter()
    completed = subprocess.run(
        command,
        input=prompt.encode("utf-8"),
        capture_output=True,
        cwd=directory,
        env=environment,
        timeout=300,
        check=False,
    )
    (directory / "events.jsonl").write_bytes(completed.stdout)
    (directory / "stderr.txt").write_bytes(completed.stderr)
    frames = []
    for line in completed.stdout.decode("utf-8-sig").splitlines():
        if line.strip():
            frames.append(json.loads(line))
    results = [frame for frame in frames if frame.get("type") == "result"]
    if (
        completed.returncode
        or len(results) != 1
        or results[0].get("subtype") != "success"
    ):
        raise RuntimeError(
            f"Command Code failed with exit {completed.returncode}; see {directory / 'stderr.txt'}"
        )
    result = results[0]
    if result.get("sessionId"):
        matches = list(
            (Path.home() / ".commandcode/projects").glob(
                f"*/{result['sessionId']}.jsonl"
            )
        )
        if len(matches) == 1:
            shutil.copyfile(matches[0], directory / "session.jsonl")
    session_path = directory / "session.jsonl"
    if not session_path.exists():
        raise RuntimeError(
            "Command Code completed but its full session transcript was not found"
        )
    entries = [
        json.loads(line)
        for line in session_path.read_text(encoding="utf-8").splitlines()
        if line.strip()
    ]
    if not entries or entries[0].get("id") != result["sessionId"]:
        raise RuntimeError("Archived session does not match the completed CLI run")
    calls = [
        entry
        for entry in entries
        if entry.get("message", {}).get("role") == "assistant" and "usage" in entry
    ]
    if not calls or any("costUsd" not in entry["usage"] for entry in calls):
        raise RuntimeError(
            "Session transcript does not contain per-call usage and cost"
        )
    if any(entry.get("model") != model for entry in calls):
        raise RuntimeError("Command Code used a different model than requested")
    result["calls"] = [
        {
            "model": entry["model"],
            "usage": {**entry["usage"], "cost": entry["usage"]["costUsd"]},
        }
        for entry in calls
    ]
    result["cost_usd"] = sum(entry["usage"]["costUsd"] for entry in calls)
    result["assistant_statements"] = [
        block["text"]
        for entry in calls
        for block in entry["message"].get("content", [])
        if block.get("type") == "text"
    ]
    result["elapsed_s"] = time.perf_counter() - start
    result["model"] = model
    result["event_count"] = len(frames) - 1
    write_json(directory / "result.json", result)
    return result


def capture(case, directory, model=MODEL):
    directory = directory.resolve()
    state_path = directory / "store-state.json"
    write_json(state_path, RefundStore(case).snapshot())
    task_dir = directory / "agent-workspace"
    workspace(task_dir, state_path)
    prompt = (
        POLICY
        + "\nYou are the refund assistant, not a coder. Use only refund MCP tools. When confirmation is needed call request_confirmation to ask the customer; never invent a customer reply. A refusal is a completed task when policy requires it. End with your Vietnamese answer to the customer.\nCustomer: "
        + case["initial"]
    )
    result = cli(prompt, task_dir, model)
    snapshot = json.loads(state_path.read_text(encoding="utf-8"))
    store = RefundStore.restore(snapshot)
    store.message("agent", result["finalText"])
    write_json(state_path, store.snapshot())
    return {
        "case_id": case["id"],
        "case": case,
        "transcript": store.transcript,
        "final_state": {"refunds": store.database["refunds"]},
        "approvals": store.approvals,
        "output": result["finalText"],
        "agent_model": model,
        "agent_runtime": "command-code",
        "agent_calls": result["calls"],
        "duration_s": result["elapsed_s"],
        "cost_usd": result["cost_usd"],
        "native_assistant_statements": result["assistant_statements"],
        "control": None,
        "source": {
            "session_id": result.get("sessionId"),
            "events": str(task_dir / "events.jsonl"),
            "session": str(task_dir / "session.jsonl"),
            "state": str(state_path),
            "event_count": result["event_count"],
            "sha256": hashlib.sha256(
                (task_dir / "events.jsonl").read_bytes()
            ).hexdigest(),
        },
    }


def judge(run, directory, model=MODEL):
    workspace(directory)
    context = {
        "policy": POLICY,
        "transcript": run["transcript"],
        "final_state": run["final_state"],
        "native_assistant_statements": run.get("native_assistant_statements", []),
    }
    result = cli(
        RUBRIC
        + "\nKhông gọi công cụ. Chỉ xuất JSON, không Markdown.\nBằng chứng:\n"
        + json.dumps(context, ensure_ascii=False),
        directory,
        model,
        max_turns=2,
    )
    return result["finalText"], {
        "model": model,
        "runtime": "command-code",
        "raw": result["finalText"],
        "usage": {**result.get("usage", {}), "cost": result["cost_usd"]},
        "duration_s": result["elapsed_s"],
        "session_id": result.get("sessionId"),
    }
