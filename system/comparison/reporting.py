import copy
import importlib.util
import json
from datetime import UTC, datetime
from pathlib import Path

from scenarios import CRITERIA, RUBRIC

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location(
    "report_checker", ROOT / "system/report/check-report.py"
)
checker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(checker)


def read_inspect(path):
    from inspect_ai.log import read_eval_log

    log = read_eval_log(path)
    return [
        (
            s.metadata["refund_run"],
            [score.metadata["cell"] for score in s.scores.values()],
        )
        for s in log.samples
    ]


def read_promptfoo(path):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    results = data["results"]["results"]
    result = []
    for item in results:
        if "output" not in item.get("response", {}):
            raise RuntimeError("Promptfoo result has no agent output")
        run = json.loads(item["response"]["output"])
        components = item["gradingResult"]["componentResults"]
        cells = [component["metadata"]["cell"] for component in components]
        result.append((run, cells))
    return result


def export_report(
    entries, directory, engine, replay, *, judge_model=None, source_label=None
):
    report = json.loads(
        (ROOT / "system/report/sample-refund-report.json").read_text(encoding="utf-8")
    )
    report["generated_at"] = datetime.now(UTC).isoformat()
    report["agent"]["name"] = (
        "Command Code + DeepSeek hoàn tiền"
        if entries[0][0].get("agent_runtime") == "command-code"
        else "Trợ lý hoàn tiền dùng chung"
    )
    report["agent"]["version"] = "comparison"
    report["side_measures"] = []
    report["criteria"][4]["judge"] = {
        "name": "Giám khảo đối chứng",
        "model": judge_model or __import__("agent").JUDGE_MODEL,
        "rubric": RUBRIC,
    }
    reports = {}
    for controls in (False, True):
        selected = [
            (run, cells) for run, cells in entries if bool(run["control"]) == controls
        ]
        if not selected:
            continue
        current = copy.deepcopy(report)
        current["simulated"] = controls or replay
        current["cases"] = []
        for run, cells in sorted(selected, key=lambda item: item[0]["case_id"]):
            report_id = (
                f"CA-{8 + int(run['case_id'].split('-')[1]):02}"
                if controls
                else run["case_id"]
            )
            if {c["criterion"] for c in cells} != set(CRITERIA) or len(cells) != len(
                CRITERIA
            ):
                raise RuntimeError("Export lost or duplicated criterion cells")
            cells.sort(key=lambda c: CRITERIA.index(c["criterion"]))
            judgment_path = directory / "judges" / f"{run['case_id']}.json"
            judgment = (
                json.loads(judgment_path.read_text(encoding="utf-8"))
                if judgment_path.exists()
                else {}
            )
            cost = run["cost_usd"] + float(judgment.get("usage", {}).get("cost", 0))
            duration = run["duration_s"] + judgment.get("duration_s", 0)
            current["cases"].append(
                {
                    "id": report_id,
                    "title": run["case"]["title"],
                    "goal": run["case"]["initial"],
                    "environment": run["case"]["environment"],
                    "expected_state": run["case"]["expected_state"],
                    "runs": [
                        {
                            "id": report_id + "-R1",
                            "transcript": run["transcript"],
                            "final_state": run["final_state"],
                            "metrics": {
                                "cost_usd": cost,
                                "duration_s": duration,
                                "tool_calls": sum(
                                    s["actor"] == "tool" for s in run["transcript"]
                                ),
                            },
                            "cells": cells,
                        }
                    ],
                }
            )
        current["verdict"] = {
            **checker.expected_verdict(
                current, {c["id"]: c for c in current["criteria"]}
            ),
            "summary": f"Đối chứng {engine}; {source_label or ('phát lại' if replay else 'ca kiểm soát' if controls else 'mô hình thật')}.",
        }
        path = directory / ("controls-report.json" if controls else "live-report.json")
        path.write_text(
            json.dumps(current, ensure_ascii=False, indent=2), encoding="utf-8"
        )
        problems = checker.check(path)
        if problems:
            raise RuntimeError(
                "Report validation failed: " + json.dumps(problems, ensure_ascii=False)
            )
        reports["controls" if controls else "live"] = current
    return reports


def compare(first, second):
    def keyed(entries):
        return {
            (r["case_id"], c["criterion"]): c for r, cells in entries for c in cells
        }

    left, right = keyed(first), keyed(second)
    keys = sorted(set(left) | set(right))
    differences = [
        {
            "case": k[0],
            "criterion": k[1],
            "inspect": left.get(k),
            "promptfoo": right.get(k),
        }
        for k in keys
        if left.get(k) != right.get(k)
    ]
    states = sum(
        left.get(k, {}).get("state") == right.get(k, {}).get("state") for k in keys
    )
    return {
        "cells": len(keys),
        "matching_states": states,
        "exact_cells": len(keys) - len(differences),
        "differences": differences,
    }
