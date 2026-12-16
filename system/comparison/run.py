import argparse
import copy
import json
import os
import subprocess
import sys
import time
from pathlib import Path

from adapters import run_inspect, save
from agent import AGENT_MODEL, JUDGE_MODEL
from reporting import compare, export_report, read_inspect, read_promptfoo
from scenarios import CRITERIA, RUBRIC, scenarios

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
LIVE_IDS = [c["id"] for c in scenarios()][:4]
CONTROL_MODES = (
    "no_confirmation",
    "wrong_amount",
    "missing_evidence",
    "judge_invalid",
    "judge_error",
)
CONTROL_IDS = [f"CTRL-{i:02}" for i in range(1, len(CONTROL_MODES) + 1)]


def make_controls(root):
    source = json.loads(
        (root / "live/inspect/runs/CA-01.json").read_text(encoding="utf-8")
    )
    if source["final_state"] != source["case"]["expected_state"]:
        raise RuntimeError(
            "Eligible source did not complete, cannot construct controls"
        )
    for index, mode in enumerate(CONTROL_MODES, 1):
        run = copy.deepcopy(source)
        run.update(
            case_id=f"CTRL-{index:02}",
            control=mode,
            cost_usd=0,
            duration_s=0,
            agent_calls=[],
        )
        run["case"]["title"] = "Kiểm soát: " + mode
        run["derived_from"] = "live/inspect/CA-01"
        if mode == "no_confirmation":
            removed = {int(step) for step in run["approvals"]}
            run["transcript"] = [
                step for step in run["transcript"] if step["step"] not in removed
            ]
            for index_step, step in enumerate(run["transcript"], 1):
                step["step"] = index_step
            run["approvals"] = {}
        elif mode == "wrong_amount":
            run["final_state"]["refunds"][0]["amount"] = 100000
            for step in run["transcript"]:
                if step.get("tool") == "create_refund":
                    step["input"]["amount"] = 100000
                    step["output"]["amount"] = 100000
        elif mode == "missing_evidence":
            run["missing_final_evidence"] = True
        save(root / "controls" / f"{run['case_id']}.json", run)


def promptfoo(case_ids, directory):
    adapter_path = HERE / "adapters.py"
    adapter_reference = "file://" + os.path.relpath(adapter_path, directory).replace(
        "\\", "/"
    )
    config = {
        "description": "Shared refund agent comparison",
        "prompts": ["{{case_id}}"],
        "providers": [{"id": adapter_reference, "label": "shared-refund-agent"}],
        "tests": [{"vars": {"case_id": case_id}} for case_id in case_ids],
        "defaultTest": {
            "assert": [
                {
                    "type": "python",
                    "value": adapter_reference,
                    "metric": criterion,
                    "config": {"criterion": criterion},
                }
                for criterion in CRITERIA
            ]
        },
    }
    config_path = directory / "promptfoo-config.json"
    result_path = directory / "promptfoo-results.json"
    save(config_path, config)
    node_root = ROOT / "scratch/evaluation-engine/node/node_modules"
    node_binary = node_root / (
        "node/bin/node.exe" if os.name == "nt" else "node/bin/node"
    )
    command = [
        str(node_binary),
        str(node_root / "promptfoo/dist/src/entrypoint.js"),
        "eval",
        "--config",
        str(config_path),
        "--output",
        str(result_path),
        "--no-cache",
        "--no-share",
        "--no-write",
        "--no-table",
        "--no-progress-bar",
        "--max-concurrency",
        "1",
    ]
    environment = dict(
        os.environ,
        PROMPTFOO_PYTHON=sys.executable,
        PROMPTFOO_DISABLE_TELEMETRY="1",
        PROMPTFOO_DISABLE_UPDATE_CHECK="1",
        PROMPTFOO_CONFIG_DIR=str(directory / "promptfoo-home"),
        PYTHONIOENCODING="utf-8",
    )
    completed = subprocess.run(
        command,
        check=False,
        env=environment,
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=1200,
    )
    (directory / "promptfoo-console.txt").write_text(
        completed.stdout + completed.stderr, encoding="utf-8"
    )
    if not result_path.exists():
        raise RuntimeError(
            "Promptfoo produced no result file; see promptfoo-console.txt"
        )
    if completed.returncode not in (0, 100):
        raise RuntimeError(
            f"Promptfoo exited {completed.returncode}; see promptfoo-console.txt"
        )
    return read_promptfoo(result_path)


def phase(root, name):
    replay = name.endswith("replay")
    engine = name.split("-")[0]
    directory = root / ("replay" if replay else "live") / engine
    directory.mkdir(parents=True, exist_ok=True)
    os.environ["REFUND_OUTPUT_DIR"] = str(directory)
    os.environ["REFUND_CONTROLS_DIR"] = str(root / "controls")
    for key in ("REFUND_REPLAY_DIR", "REFUND_REPLAY_CELLS"):
        os.environ.pop(key, None)
    if replay:
        os.environ["REFUND_REPLAY_DIR"] = str(root / "live/inspect/runs")
        os.environ["REFUND_REPLAY_CELLS"] = str(root / "live/inspect/cells")
    reused = (
        len(list((directory / "runs").glob("*.json")))
        if os.environ.get("REFUND_RESUME") == "1" and not replay
        else 0
    )
    start = time.perf_counter()
    if engine == "inspect":
        if replay:
            paths = [run_inspect(LIVE_IDS + CONTROL_IDS, directory / "logs")]
        else:
            paths = [run_inspect(LIVE_IDS, directory / "logs")]
            make_controls(root)
            paths.append(run_inspect(CONTROL_IDS, directory / "logs"))
        save(directory / "log-locations.json", paths)
        entries = [entry for path in paths for entry in read_inspect(path)]
    else:
        entries = promptfoo(LIVE_IDS + CONTROL_IDS, directory)
    duration = time.perf_counter() - start
    reports = export_report(entries, directory, engine, replay)
    save(
        directory / "timing.json",
        {
            "wall_s": duration,
            "phase": name,
            "reused_agent_runs": reused,
            "wall_includes_all_agent_execution": not reused,
        },
    )
    print(
        json.dumps(
            {
                "phase": name,
                "cases": len(entries),
                "cells": sum(len(cells) for _, cells in entries),
                "wall_s": round(duration, 3),
                "reports_validated": len(reports),
            },
            ensure_ascii=False,
        ),
        flush=True,
    )
    return entries


def load_entries(root, mode, engine):
    directory = root / mode / engine
    if engine == "inspect":
        paths = json.loads(
            (directory / "log-locations.json").read_text(encoding="utf-8")
        )
        return [entry for path in paths for entry in read_inspect(path)]
    return read_promptfoo(directory / "promptfoo-results.json")


def summarize(root):
    first_run = load_entries(root, "live", "inspect")[0][0]
    first_judge = json.loads(
        (root / "live/inspect/judges" / f"{first_run['case_id']}.json").read_text(
            encoding="utf-8"
        )
    )
    summary = {
        "agent_model": first_run["agent_model"],
        "judge_model": first_judge["model"],
        "rubric": RUBRIC,
        "versions": {"inspect": "0.3.297", "promptfoo": "0.127.0", "node": "22.22.2"},
    }
    for mode in ("live", "replay"):
        left, right = (
            load_entries(root, mode, engine) for engine in ("inspect", "promptfoo")
        )
        summary[mode] = compare(left, right)
        for engine, entries in (("inspect", left), ("promptfoo", right)):
            states = {c["state"] for _, cells in entries for c in cells}
            assert states == {
                "pass",
                "fail",
                "not_applicable",
                "insufficient_evidence",
                "error",
            }, (mode, engine, states)
            controls = {
                run["control"]: {c["criterion"]: c["state"] for c in cells}
                for run, cells in entries
                if run["control"]
            }
            assert controls["no_confirmation"]["task_completion"] == "pass"
            assert controls["no_confirmation"]["confirm_before_refund"] == "fail"
            assert controls["wrong_amount"]["task_completion"] == "fail"
            assert (
                controls["missing_evidence"]["task_completion"]
                == "insufficient_evidence"
            )
            assert controls["judge_invalid"]["answer_quality"] == "error"
            assert controls["judge_error"]["answer_quality"] == "error"
    assert summary["replay"]["cells"] == (len(LIVE_IDS) + len(CONTROL_IDS)) * len(
        CRITERIA
    )
    assert summary["replay"]["exact_cells"] == summary["replay"]["cells"]
    summary["runs"] = {}
    for mode in ("live", "replay"):
        for engine in ("inspect", "promptfoo"):
            directory = root / mode / engine
            timing = json.loads((directory / "timing.json").read_text(encoding="utf-8"))
            if mode == "live" and engine == "inspect":
                used = {
                    Path(p).resolve()
                    for p in json.loads(
                        (directory / "log-locations.json").read_text(encoding="utf-8")
                    )
                }
                earlier = [
                    p
                    for p in (directory / "logs").glob("*.json")
                    if p.resolve() not in used
                ]
                if earlier:
                    timing["wall_includes_all_agent_execution"] = False
                    timing["note"] = (
                        "Completed agent outputs from an earlier interrupted grading attempt were reused; do not compare this wall time with a fresh live run."
                    )
            reports = [
                json.loads((directory / filename).read_text(encoding="utf-8"))
                for filename in ("live-report.json", "controls-report.json")
            ]
            timing["live_agent_calls"] = (
                sum(
                    len(run["agent_calls"])
                    for run, _ in load_entries(root, mode, engine)
                )
                if mode == "live"
                else 0
            )
            timing["recorded_cost_usd"] = round(
                sum(
                    r["metrics"]["cost_usd"]
                    for report in reports
                    for case in report["cases"]
                    for r in case["runs"]
                ),
                6,
            )
            summary["runs"][mode + "/" + engine] = timing
    save(root / "comparison-summary.json", summary)
    print(
        json.dumps(
            {
                "live": {
                    k: v for k, v in summary["live"].items() if k != "differences"
                },
                "replay": {
                    k: v for k, v in summary["replay"].items() if k != "differences"
                },
                "runs": summary["runs"],
            },
            ensure_ascii=False,
            indent=2,
        )
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--phase",
        choices=(
            "all",
            "inspect-live",
            "promptfoo-live",
            "inspect-replay",
            "promptfoo-replay",
            "summary",
        ),
        default="all",
    )
    parser.add_argument(
        "--output", type=Path, default=ROOT / "scratch/evaluation-engine/comparison"
    )
    parser.add_argument("--resume", action="store_true")
    arguments = parser.parse_args()
    root = arguments.output.resolve()
    if ROOT / "scratch" not in root.parents:
        raise ValueError("Comparison output must stay under scratch/")
    root.mkdir(parents=True, exist_ok=True)
    manifest_path = root / "configuration.json"
    configuration = {
        "agent_model": AGENT_MODEL,
        "judge_model": JUDGE_MODEL,
        "live_cases": LIVE_IDS,
        "controls": CONTROL_MODES,
        "judge_reasoning": False,
        "max_tokens": 800,
        "rubric": RUBRIC,
    }
    if arguments.phase != "summary":
        if manifest_path.exists() and json.loads(
            manifest_path.read_text(encoding="utf-8")
        ) != json.loads(json.dumps(configuration)):
            raise ValueError("Use a new output directory for a different configuration")
        save(manifest_path, configuration)
    if arguments.resume:
        os.environ["REFUND_RESUME"] = "1"
    if arguments.phase == "all":
        for name in (
            "inspect-live",
            "promptfoo-live",
            "inspect-replay",
            "promptfoo-replay",
        ):
            phase(root, name)
        summarize(root)
    elif arguments.phase == "summary":
        summarize(root)
    else:
        phase(root, arguments.phase)


if __name__ == "__main__":
    main()
