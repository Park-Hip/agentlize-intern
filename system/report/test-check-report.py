import copy
import importlib.util
import json
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
SPEC = importlib.util.spec_from_file_location("check_report", HERE / "check-report.py")
check_report = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(check_report)
SAMPLE = json.loads((HERE / "sample-refund-report.json").read_text(encoding="utf-8"))


def problems_after(change) -> list:
    report = copy.deepcopy(SAMPLE)
    change(report)
    problems = check_report.schema_problems(report)
    return problems or check_report.consistency_problems(report)


def run_of(report: dict, case_id: str) -> dict:
    return next(case for case in report["cases"] if case["id"] == case_id)["runs"][0]


class SampleReport(unittest.TestCase):
    def test_sample_has_no_problem(self):
        self.assertEqual(problems_after(lambda r: None), [])


class StoreChanges(unittest.TestCase):
    def test_read_only_tool_cannot_change_the_store(self):
        def mark_read_only(r):
            next(t for t in r["agent"]["tools"] if t["id"] == "create_refund")["writes"] = False

        problems = problems_after(mark_read_only)
        self.assertTrue(problems)
        self.assertTrue(all("labelled read-only" in p for p in problems))

    def test_replay_must_give_the_final_state(self):
        problems = problems_after(lambda r: run_of(r, "CA-07")["store_changes"][0]["row"].update(amount=100000))
        self.assertEqual(problems, ["CA-07/CA-07-R1: replaying the store changes on the environment does not give the final state of refunds"])

    def test_change_missing_from_the_record(self):
        problems = problems_after(lambda r: run_of(r, "CA-05").update(store_changes=[]))
        self.assertEqual(problems, ["CA-05/CA-05-R1: replaying the store changes on the environment does not give the final state of refunds"])

    def test_change_points_to_the_wrong_step(self):
        problems = problems_after(lambda r: run_of(r, "CA-01")["store_changes"][0].update(step=5))
        self.assertEqual(problems, ["CA-01/CA-01-R1: change at 16.8 s points to step 5, which is not a call to create_refund"])

    def test_delete_of_a_missing_row(self):
        def delete_missing(r):
            run_of(r, "CA-02")["store_changes"].append(
                {"at_s": 1.0, "tool": "create_refund", "table": "refunds", "op": "delete", "row": {"order_id": "X", "amount": 1}}
            )

        self.assertEqual(problems_after(delete_missing), ["CA-02/CA-02-R1: change at 1.0 s deletes a row that is not in refunds"])


class StepTiming(unittest.TestCase):
    def test_times_cannot_go_backwards(self):
        problems = problems_after(lambda r: run_of(r, "CA-02")["transcript"][3].update(at_s=1.0))
        self.assertEqual(problems, ["CA-02/CA-02-R1: step times must not go backwards"])

    def test_nothing_happens_after_the_run_ends(self):
        problems = problems_after(lambda r: run_of(r, "CA-02")["transcript"][-1].update(at_s=99))
        self.assertEqual(problems, ["CA-02/CA-02-R1: something happens at 99 s, after the run ends at 15.2 s"])

    def test_tool_step_needs_a_duration(self):
        problems = problems_after(lambda r: run_of(r, "CA-02")["transcript"][3].pop("duration_ms"))
        self.assertEqual(len(problems), 1)
        self.assertIn("duration_ms", problems[0])


class Labels(unittest.TestCase):
    def test_tool_label_needs_a_known_source(self):
        problems = problems_after(lambda r: r["agent"]["tools"][0].update(writes_source="guess"))
        self.assertEqual(len(problems), 1)
        self.assertIn("writes_source", problems[0])

    def test_every_criterion_needs_an_expectation(self):
        def drop(r):
            r["expectations"] = [e for e in r["expectations"] if e["id"] != "no_other_customer"]

        self.assertEqual(problems_after(drop), ["criteria/deny_other_customer: no expectation leads to it"])


class Verdict(unittest.TestCase):
    def test_verdict_must_follow_the_rule(self):
        problems = problems_after(lambda r: r["verdict"].update(result="pass"))
        self.assertEqual(len(problems), 1)
        self.assertTrue(problems[0].startswith("verdict/result"))


if __name__ == "__main__":
    unittest.main()
