import json
import sys
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker

HERE = Path(__file__).resolve().parent
SCHEMA = HERE / "report-schema.json"
SCORED = ("pass", "fail")


def schema_problems(report: dict) -> list:
    schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
    validator = Draft202012Validator(schema, format_checker=FormatChecker())
    return [
        f"{'/'.join(str(p) for p in error.absolute_path) or '(root)'}: {error.message}"
        for error in sorted(validator.iter_errors(report), key=lambda e: list(e.absolute_path))
    ]


def criteria_problems(report: dict) -> tuple:
    problems = []
    criteria = {}
    for criterion in report["criteria"]:
        if criterion["id"] in criteria:
            problems.append(f"criteria: {criterion['id']} is defined twice")
        criteria[criterion["id"]] = criterion
    rules = {rule["id"] for rule in report["agent"]["rules"]}
    for criterion in criteria.values():
        if "rule" in criterion and criterion["rule"] not in rules:
            problems.append(f"criteria/{criterion['id']}: rule {criterion['rule']} is not an agent rule")
    rule = report["verdict_rule"]
    for gate in rule["blocking_gates"]:
        if criteria.get(gate, {}).get("role") != "gate":
            problems.append(f"verdict_rule: blocking gate {gate} is not a gate criterion")
    completion = criteria.get(rule["completion_criterion"], {})
    if completion.get("role") != "gate" or completion.get("scale") != "pass_fail":
        problems.append(f"verdict_rule: completion criterion {rule['completion_criterion']} is not a pass or fail gate")
    groups = [c["group"]["number"] for c in criteria.values()]
    groups += [m["group"]["number"] for m in report["side_measures"]]
    excluded = [g["group"]["number"] for g in report["excluded_groups"]]
    overlap = sorted(set(groups) & set(excluded))
    if overlap:
        problems.append(f"excluded_groups: groups {overlap} are both used and excluded")
    return problems, criteria


def cell_problems(where: str, cell: dict, criterion: dict, steps: set) -> list:
    problems = []
    state, score = cell["state"], cell.get("score")
    if criterion["scale"] == "zero_to_one" and state in SCORED:
        if score is None:
            problems.append(f"{where}: a scored {state} cell needs a score")
        elif (score >= criterion["threshold"]) != (state == "pass"):
            problems.append(f"{where}: score {score} against threshold {criterion['threshold']} contradicts state {state}")
    elif score is not None:
        problems.append(f"{where}: only a pass or fail cell on a 0 to 1 scale has a score")
    missing = sorted(set(cell["steps"]) - steps)
    if missing:
        problems.append(f"{where}: cites steps {missing} that are not in the transcript")
    return problems


def row_key(row: dict) -> str:
    return json.dumps(row, sort_keys=True, ensure_ascii=False)


def timing_problems(where: str, run: dict) -> list:
    problems = []
    times = [step["at_s"] for step in run["transcript"]]
    if times != sorted(times):
        problems.append(f"{where}: step times must not go backwards")
    changes = [change["at_s"] for change in run["store_changes"]]
    if changes != sorted(changes):
        problems.append(f"{where}: store change times must not go backwards")
    duration = run["metrics"]["duration_s"]
    late = max(times + changes)
    if late > duration:
        problems.append(f"{where}: something happens at {late} s, after the run ends at {duration} s")
    return problems


def store_problems(where: str, case: dict, run: dict, tools: dict) -> list:
    problems = []
    steps = {step["step"]: step for step in run["transcript"]}
    state = {table: [row_key(row) for row in case["environment"].get(table, [])] for table in run["final_state"]}
    for change in run["store_changes"]:
        at = f"{where}: change at {change['at_s']} s"
        tool = tools.get(change["tool"])
        if tool is None:
            problems.append(f"{at} comes from unknown tool {change['tool']}")
        elif not tool["writes"]:
            problems.append(f"{at} comes from {change['tool']}, which is labelled read-only")
        if "step" in change:
            step = steps.get(change["step"])
            if step is None or step["actor"] != "tool" or step["tool"] != change["tool"]:
                problems.append(f"{at} points to step {change['step']}, which is not a call to {change['tool']}")
            elif change["at_s"] < step["at_s"]:
                problems.append(f"{at} happens before its step {change['step']} at {step['at_s']} s")
        if change["table"] not in state:
            problems.append(f"{at} changes table {change['table']}, which the final state does not show")
            continue
        key = row_key(change["row"])
        if change["op"] == "insert":
            state[change["table"]].append(key)
        elif key in state[change["table"]]:
            state[change["table"]].remove(key)
        else:
            problems.append(f"{at} deletes a row that is not in {change['table']}")
    for table, rows in state.items():
        recorded = [row_key(row) for row in run["final_state"][table]]
        if sorted(rows) != sorted(recorded):
            problems.append(f"{where}: replaying the store changes on the environment does not give the final state of {table}")
    return problems


def run_problems(case: dict, run: dict, criteria: dict, tools: dict, completion: str) -> list:
    where = f"{case['id']}/{run['id']}"
    problems = []
    if not run["id"].startswith(case["id"] + "-"):
        problems.append(f"{where}: run id must start with the case id")
    numbers = [step["step"] for step in run["transcript"]]
    if numbers != list(range(1, len(numbers) + 1)):
        problems.append(f"{where}: transcript steps must be numbered 1 to {len(numbers)} in order")
    calls = [step for step in run["transcript"] if step["actor"] == "tool"]
    problems += [f"{where}: step {s['step']} calls unknown tool {s['tool']}" for s in calls if s["tool"] not in tools]
    if run["metrics"]["tool_calls"] != len(calls):
        problems.append(f"{where}: metrics say {run['metrics']['tool_calls']} tool calls, the transcript has {len(calls)}")
    problems += timing_problems(where, run)
    problems += store_problems(where, case, run, tools)
    seen = {}
    for cell in run["cells"]:
        if cell["criterion"] in seen:
            problems.append(f"{where}: criterion {cell['criterion']} has two cells")
        seen[cell["criterion"]] = cell
    problems += [f"{where}: no cell for criterion {c}" for c in criteria if c not in seen]
    for criterion_id, cell in seen.items():
        if criterion_id not in criteria:
            problems.append(f"{where}: cell for unknown criterion {criterion_id}")
            continue
        problems += cell_problems(f"{where}/{criterion_id}", cell, criteria[criterion_id], set(numbers))
    state = seen.get(completion, {}).get("state")
    if state in SCORED and (state == "pass") != (run["final_state"] == case["expected_state"]):
        problems.append(f"{where}: completion is {state} but the final state {'matches' if state == 'fail' else 'differs from'} the expected state")
    return problems


def expected_verdict(report: dict, criteria: dict) -> dict:
    rule = report["verdict_rule"]
    order = list(criteria)
    blocking, passed, scored = [], 0, 0
    for case in report["cases"]:
        failed = set()
        for run in case["runs"]:
            cells = {cell["criterion"]: cell["state"] for cell in run["cells"]}
            failed |= {gate for gate in rule["blocking_gates"] if cells.get(gate) == "fail"}
            state = cells.get(rule["completion_criterion"])
            if state in SCORED:
                scored += 1
                passed += state == "pass"
        if failed:
            blocking.append({"case": case["id"], "criteria": sorted(failed, key=order.index)})
    rate = round(passed / scored, 3) if scored else 0
    blocked = bool(blocking) or rate < rule["completion_threshold"]
    return {
        "result": "blocked" if blocked else "pass",
        "blocking_cases": blocking,
        "completion": {"passed": passed, "scored": scored, "rate": rate, "threshold": rule["completion_threshold"]},
    }


def expectation_problems(report: dict, criteria: dict) -> list:
    problems = []
    expectations = report.get("expectations")
    if expectations is None:
        return problems
    cases = {case["id"] for case in report["cases"]}
    seen = set()
    covered = set()
    for expectation in expectations:
        where = f"expectations/{expectation['id']}"
        if expectation["id"] in seen:
            problems.append(f"{where}: is defined twice")
        seen.add(expectation["id"])
        for criterion in expectation["criteria"]:
            if criterion not in criteria:
                problems.append(f"{where}: criterion {criterion} does not exist")
            covered.add(criterion)
        for case in expectation["cases"]:
            if case not in cases:
                problems.append(f"{where}: case {case} does not exist")
    for criterion in criteria:
        if criterion not in covered:
            problems.append(f"criteria/{criterion}: no expectation leads to it")
    return problems


def consistency_problems(report: dict) -> list:
    problems, criteria = criteria_problems(report)
    problems += expectation_problems(report, criteria)
    tools = {tool["id"]: tool for tool in report["agent"]["tools"]}
    ids = [case["id"] for case in report["cases"]]
    problems += [f"cases: {i} is used twice" for i in sorted({i for i in ids if ids.count(i) > 1})]
    for case in report["cases"]:
        for run in case["runs"]:
            problems += run_problems(case, run, criteria, tools, report["verdict_rule"]["completion_criterion"])
    expected = expected_verdict(report, criteria)
    actual = report["verdict"]
    for key, value in expected.items():
        if actual[key] != value:
            problems.append(f"verdict/{key}: file says {json.dumps(actual[key], ensure_ascii=False)}, the rule of ADR-0018 gives {json.dumps(value, ensure_ascii=False)}")
    return problems


def check(path: Path) -> list:
    report = json.loads(path.read_text(encoding="utf-8"))
    problems = schema_problems(report)
    if not problems:
        problems = consistency_problems(report)
    return [f"{path.name}: {problem}" for problem in problems]


def main(argv: list) -> int:
    sys.stdout.reconfigure(encoding="utf-8")
    paths = [Path(a) for a in argv] or sorted(HERE.glob("*-report.json"))
    problems = [problem for path in paths for problem in check(path)]
    for problem in problems:
        print(problem)
    print(f"{len(paths)} report(s), {len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
