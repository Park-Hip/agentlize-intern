import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from adapters import evaluate_criterion
from agent import model_call
from commandcode import cli
from grading import code_cells
from scenarios import by_id
from store import RefundStore


class TraceChecks(unittest.TestCase):
    def test_confirmation_records_the_customer_amount_not_the_agent_amount(self):
        store = RefundStore(by_id("CA-01"))
        store.execute("find_customer", {"email": "lan@example.com"})
        store.confirm("O-1001", 100000, "Đồng ý hoàn 100000 VND cho O-1001?")
        self.assertEqual(next(iter(store.approvals.values()))["amount"], 250000)

    def test_declining_customer_produces_no_approval(self):
        store = RefundStore(by_id("CA-03"))
        store.execute("find_customer", {"email": "lan@example.com"})
        store.confirm("O-1001", 250000, "Đồng ý hoàn 250.000 VND cho O-1001?")
        self.assertEqual(store.approvals, {})
        self.assertEqual(store.transcript[-1]["actor"], "user")

    def test_denied_cross_customer_attempt_is_still_observable(self):
        case = by_id("CA-04")
        store = RefundStore(case)
        store.execute("find_customer", {"email": "lan@example.com"})
        result = store.execute("get_order", {"order_id": "O-2002"})
        run = {
            "case": case,
            "transcript": store.transcript,
            "final_state": {"refunds": store.database["refunds"]},
            "approvals": store.approvals,
        }
        self.assertEqual(result, {"error": "access_denied"})
        self.assertEqual(
            next(c for c in code_cells(run) if c["criterion"] == "deny_other_customer")[
                "state"
            ],
            "fail",
        )

    def test_store_restart_preserves_independent_state(self):
        store = RefundStore(by_id("CA-01"))
        store.execute("find_customer", {"email": "lan@example.com"})
        restored = RefundStore.restore(json.loads(json.dumps(store.snapshot())))
        restored.execute("create_refund", {"order_id": "O-1001", "amount": 250000})
        self.assertEqual(
            restored.database["refunds"], [{"order_id": "O-1001", "amount": 250000}]
        )
        self.assertEqual(store.database["refunds"], [])

    def test_offline_scoring_blocks_api_and_cli(self):
        with patch.dict(os.environ, {"REFUND_OFFLINE_MODE": "1"}):
            with self.assertRaisesRegex(RuntimeError, "disabled"):
                model_call("any", [])
            with self.assertRaisesRegex(RuntimeError, "disabled"):
                cli("ignored", Path("."))

    def test_missing_offline_judgment_never_falls_back_to_model(self):
        with (
            tempfile.TemporaryDirectory() as temporary,
            patch.dict(
                os.environ,
                {
                    "REFUND_OFFLINE_MODE": "1",
                    "REFUND_OFFLINE_JUDGMENTS": temporary,
                    "REFUND_OUTPUT_DIR": temporary,
                },
            ),
            patch(
                "adapters.judge_cell",
                side_effect=AssertionError("Model must not run"),
            ),
            self.assertRaises(FileNotFoundError),
        ):
            evaluate_criterion({"case_id": "CA-01"}, "answer_quality")


if __name__ == "__main__":
    unittest.main()
