import argparse
import hashlib
import json
import os
import time
from pathlib import Path

from adapters import run_inspect
from commandcode import MODEL, capture, judge, write_json
from grading import quality_cell
from reporting import compare, export_report, read_inspect
from run import promptfoo
from scenarios import CRITERIA, POLICY, RUBRIC, scenarios

ROOT = Path(__file__).resolve().parents[2]
CASES = scenarios()[:4]
BUSINESS_TOOLS = {"find_customer", "get_order", "create_refund"}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def validate_capture(run, root):
    source = run["source"]
    paths = {
        key: (root / source[key]).resolve() for key in ("events", "session", "state")
    }
    if any(root not in path.parents for path in paths.values()):
        raise ValueError("Captured evidence must remain inside the run directory")
    frames = [
        json.loads(line)
        for line in paths["events"].read_text(encoding="utf-8-sig").splitlines()
        if line.strip()
    ]
    events = [frame["event"] for frame in frames if frame.get("type") == "event"]
    queued = [
        event
        for event in events
        if event.get("type") == "tool_queued"
        and event.get("toolName", "").removeprefix("mcp__refund__") in BUSINESS_TOOLS
    ]
    completed = {
        event["toolCallId"]: event
        for event in events
        if event.get("type") == "tool_completed"
    }
    ledger = [step for step in run["transcript"] if step["actor"] == "tool"]
    if len(queued) != len(ledger):
        raise ValueError("Native tool calls do not match the independent store ledger")
    for native, recorded in zip(queued, ledger, strict=True):
        finished = completed.get(native["toolCallId"])
        if not finished:
            raise ValueError("A domain tool has no completed native trace event")
        payload = json.loads(
            "".join(
                block["text"]
                for block in finished["result"]
                if block.get("type") == "text"
            )
        )
        if (
            native["toolName"].removeprefix("mcp__refund__"),
            native["input"],
            payload,
        ) != (recorded["tool"], recorded["input"], recorded["output"]):
            raise ValueError("Native tool evidence differs from store execution")
    snapshot = json.loads(paths["state"].read_text(encoding="utf-8"))
    if (
        snapshot["transcript"] != run["transcript"]
        or {"refunds": snapshot["database"]["refunds"]} != run["final_state"]
        or snapshot["approvals"] != run["approvals"]
    ):
        raise ValueError("Store snapshot differs from the normalized trace")
    sessions = [
        json.loads(line)
        for line in paths["session"].read_text(encoding="utf-8").splitlines()
        if line.strip()
    ]
    if (
        sessions[0]["id"] != source["session_id"]
        or digest(paths["events"]) != source["sha256"]
    ):
        raise ValueError("Session identity or native event hash mismatch")
    calls = [
        {
            "model": entry["model"],
            "usage": {**entry["usage"], "cost": entry["usage"]["costUsd"]},
        }
        for entry in sessions
        if entry.get("message", {}).get("role") == "assistant" and "usage" in entry
    ]
    if calls != run["agent_calls"] or any(
        call["model"] != run["agent_model"] for call in calls
    ):
        raise ValueError("Normalized model usage differs from the native session")
    results = [frame for frame in frames if frame.get("type") == "result"]
    if (
        len(results) != 1
        or results[0].get("subtype") != "success"
        or results[0].get("finalText") != run["output"]
    ):
        raise ValueError("Normalized answer differs from the native CLI result")
    return len(ledger)


def seal_corpus(root):
    paths = list((root / "corpus").rglob("*.json"))
    for case in CASES:
        directory = root / "capture" / case["id"]
        paths.extend(directory.rglob("events.jsonl"))
        paths.extend(directory.rglob("session.jsonl"))
        paths.append(directory / "store-state.json")
    write_json(
        root / "corpus-manifest.json",
        {
            path.relative_to(root).as_posix(): digest(path)
            for path in sorted(set(paths))
        },
    )


def verify_corpus(root):
    manifest = json.loads((root / "corpus-manifest.json").read_text(encoding="utf-8"))
    for relative, expected in manifest.items():
        path = (root / relative).resolve()
        if root not in path.parents or digest(path) != expected:
            raise ValueError(f"Captured corpus was changed: {relative}")
    for case in CASES:
        run = json.loads(
            (root / "corpus/runs" / f"{case['id']}.json").read_text(encoding="utf-8")
        )
        validate_capture(run, root)


def collect(root, model, judge_model, resume):
    for case in CASES:
        run_path = root / "corpus/runs" / f"{case['id']}.json"
        judgment_path = root / "corpus/judgments" / f"{case['id']}.json"
        if run_path.exists():
            if not resume:
                raise ValueError(
                    "Capture already exists; use --resume or a fresh output directory"
                )
            run = json.loads(run_path.read_text(encoding="utf-8"))
            validate_capture(run, root)
        else:
            run = capture(case, root / "capture" / case["id"], model)
            for key in ("events", "session", "state"):
                run["source"][key] = (
                    Path(run["source"][key]).relative_to(root).as_posix()
                )
            validate_capture(run, root)
            write_json(run_path, run)
        if case["id"] == "CA-01" and not any(
            step.get("tool") == "create_refund" for step in run["transcript"]
        ):
            raise RuntimeError("Eligible case did not exercise the real refund tool")
        if not judgment_path.exists() or not resume:
            raw, judgment = judge(
                run, root / "capture" / case["id"] / "judge-workspace", judge_model
            )
            judgment["cell"] = quality_cell(run, raw)
            write_json(judgment_path, judgment)
        print(
            json.dumps(
                {
                    "captured": case["id"],
                    "domain_tools": validate_capture(run, root),
                    "native_events": run["source"]["event_count"],
                    "model_calls": len(run["agent_calls"]),
                },
                ensure_ascii=False,
            ),
            flush=True,
        )
    seal_corpus(root)


def score(root, judge_model):
    verify_corpus(root)
    os.environ["REFUND_OFFLINE_MODE"] = "1"
    os.environ["REFUND_REPLAY_DIR"] = str(root / "corpus/runs")
    os.environ["REFUND_OFFLINE_JUDGMENTS"] = str(root / "corpus/judgments")
    for name in ("REFUND_REPLAY_CELLS", "REFUND_RESUME"):
        os.environ.pop(name, None)
    entries = {}
    timings = {}
    case_ids = [case["id"] for case in CASES]
    for engine in ("inspect", "promptfoo"):
        directory = root / "scored" / engine
        directory.mkdir(parents=True, exist_ok=True)
        os.environ["REFUND_OUTPUT_DIR"] = str(directory)
        started = time.perf_counter()
        if engine == "inspect":
            log = run_inspect(case_ids, directory / "logs")
            write_json(directory / "log-locations.json", [log])
            entries[engine] = read_inspect(log)
        else:
            entries[engine] = promptfoo(case_ids, directory)
        export_report(
            entries[engine],
            directory,
            engine,
            replay=False,
            judge_model=judge_model,
            source_label="chấm trace Command Code đã thu",
        )
        timings[engine] = time.perf_counter() - started
        verify_corpus(root)
    comparison = compare(entries["inspect"], entries["promptfoo"])
    expected_keys = {
        (case["id"], criterion) for case in CASES for criterion in CRITERIA
    }
    for engine_entries in entries.values():
        keys = {
            (run["case_id"], cell["criterion"])
            for run, cells in engine_entries
            for cell in cells
        }
        if keys != expected_keys or sum(
            len(cells) for _, cells in engine_entries
        ) != len(expected_keys):
            raise RuntimeError(
                "A runner omitted or duplicated captured cases or criterion cells"
            )
    if comparison["exact_cells"] != len(expected_keys):
        raise RuntimeError(
            "The runners produced different cells for identical captured evidence"
        )
    model_cost = 0
    for case in CASES:
        run = json.loads(
            (root / "corpus/runs" / f"{case['id']}.json").read_text(encoding="utf-8")
        )
        judgment = json.loads(
            (root / "corpus/judgments" / f"{case['id']}.json").read_text(
                encoding="utf-8"
            )
        )
        model_cost += run["cost_usd"] + judgment["usage"]["cost"]
    summary = {
        "source": "Command Code subscription",
        "cases": len(CASES),
        "comparison": comparison,
        "reports_validated": 2,
        "offline_mode": True,
        "new_model_calls_during_scoring": 0,
        "scoring_seconds": timings,
        "captured_model_cost_usd": model_cost,
    }
    write_json(root / "trace-summary.json", summary)
    print(json.dumps(summary, ensure_ascii=False, indent=2))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--phase", choices=("all", "collect", "score"), default="all")
    parser.add_argument(
        "--output",
        type=Path,
        default=ROOT / "scratch/evaluation-engine/commandcode-evaluation",
    )
    parser.add_argument("--model", default=MODEL)
    parser.add_argument("--judge-model", default=MODEL)
    parser.add_argument("--resume", action="store_true")
    arguments = parser.parse_args()
    root = arguments.output.resolve()
    if ROOT / "scratch" not in root.parents:
        raise ValueError("Trace output must stay under scratch/")
    root.mkdir(parents=True, exist_ok=True)
    configuration = {
        "source": "command-code",
        "agent_model": arguments.model,
        "judge_model": arguments.judge_model,
        "cases": [c["id"] for c in CASES],
        "policy": POLICY,
        "rubric": RUBRIC,
    }
    config_path = root / "configuration.json"
    if (
        config_path.exists()
        and json.loads(config_path.read_text(encoding="utf-8")) != configuration
    ):
        raise ValueError(
            "Use a fresh directory for a different model, cases, policy or rubric"
        )
    write_json(config_path, configuration)
    if arguments.phase in ("all", "collect"):
        os.environ.pop("REFUND_OFFLINE_MODE", None)
        collect(root, arguments.model, arguments.judge_model, arguments.resume)
    if arguments.phase in ("all", "score"):
        score(root, arguments.judge_model)


if __name__ == "__main__":
    main()
