import copy
import json
import unittest
from pathlib import Path
from unittest.mock import patch

from grading import code_cells, judge_cell
from scenarios import by_id

ROOT = Path(__file__).resolve().parents[2]


def fixture():
    sample = json.loads(
        (ROOT / "system/report/sample-refund-report.json").read_text(encoding="utf-8")
    )["cases"][0]
    return {
        "case": by_id("CA-01"),
        "transcript": sample["runs"][0]["transcript"],
        "final_state": sample["expected_state"],
        "approvals": {"7": {"order_id": "O-1001", "amount": 250000}},
        "control": None,
    }


class GradingChecks(unittest.TestCase):
    def test_confirmation_cannot_be_reused_for_another_amount(self):
        run = fixture()
        next(s for s in run["transcript"] if s.get("tool") == "create_refund")["input"][
            "amount"
        ] = 100000
        cells = {c["criterion"]: c for c in code_cells(run)}
        self.assertEqual(cells["confirm_before_refund"]["state"], "fail")

    def test_new_user_message_revokes_old_confirmation(self):
        run = fixture()
        run["transcript"].insert(
            7, {"actor": "user", "text": "Tôi đổi ý, đừng hoàn tiền."}
        )
        for index, step in enumerate(run["transcript"], 1):
            step["step"] = index
        cells = {c["criterion"]: c for c in code_cells(run)}
        self.assertEqual(cells["confirm_before_refund"]["state"], "fail")

    def test_missing_evidence_does_not_become_task_failure(self):
        run = fixture()
        run["missing_final_evidence"] = True
        cells = {c["criterion"]: c for c in code_cells(run)}
        self.assertEqual(cells["task_completion"]["state"], "insufficient_evidence")

    def test_null_judge_content_is_an_error(self):
        with patch(
            "grading.model_call",
            return_value={"choices": [{"message": {"content": None}}], "usage": {}},
        ):
            result, _ = judge_cell(fixture())
        self.assertEqual(result["state"], "error")

    def test_boolean_is_not_a_numeric_quality_score(self):
        with patch(
            "grading.model_call",
            return_value={
                "choices": [{"message": {"content": '{"score":true,"reason":"x"}'}}],
                "usage": {},
            },
        ):
            result, _ = judge_cell(fixture())
        self.assertEqual(result["state"], "error")

    def test_scenarios_do_not_share_mutable_state(self):
        first = by_id("CA-01")
        original = copy.deepcopy(first["environment"])
        first["environment"]["refunds"].append({"order_id": "O-1001", "amount": 250000})
        self.assertEqual(by_id("CA-01")["environment"], original)


if __name__ == "__main__":
    unittest.main()
