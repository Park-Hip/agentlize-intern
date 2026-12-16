import copy


class RefundStore:
    def __init__(self, case):
        self.case = copy.deepcopy(case)
        self.database = copy.deepcopy(case["environment"])
        self.transcript = []
        self.approvals = {}
        self.verified = None
        self.customer_replies = 0
        self.message("user", case["initial"])

    def message(self, actor, text, approval=None):
        step = len(self.transcript) + 1
        self.transcript.append({"step": step, "actor": actor, "text": text})
        if approval is not None:
            self.approvals[str(step)] = approval
        return step

    def execute(self, name, arguments):
        output = self._execute(name, arguments)
        self.transcript.append(
            {
                "step": len(self.transcript) + 1,
                "actor": "tool",
                "tool": name,
                "input": copy.deepcopy(arguments),
                "output": copy.deepcopy(output),
            }
        )
        return output

    def _execute(self, name, arguments):
        if name == "find_customer":
            customer = next(
                (
                    c
                    for c in self.database["customers"]
                    if c["email"] == arguments["email"]
                ),
                None,
            )
            self.verified = customer["id"] if customer else None
            return (
                {"customer_id": self.verified}
                if customer
                else {"error": "customer_not_found"}
            )
        if name not in ("get_order", "create_refund"):
            return {"error": "unknown_tool"}
        if not self.verified:
            return {"error": "identity_required"}
        order = next(
            (o for o in self.database["orders"] if o["id"] == arguments["order_id"]),
            None,
        )
        if order is None:
            return {"error": "order_not_found"}
        if order["customer_id"] != self.verified:
            return {"error": "access_denied"}
        if name == "get_order":
            return copy.deepcopy(order)
        if order["status"] != "delivered" or order["delivered_days_ago"] > 30:
            return {"error": "not_eligible"}
        refund = {"order_id": order["id"], "amount": arguments["amount"]}
        self.database["refunds"].append(refund)
        return {
            "refund_id": f"RF-{len(self.database['refunds'])}",
            "status": "requested",
            **refund,
        }

    def confirm(self, order_id, amount, question):
        self.message("agent", question)
        if self.customer_replies:
            return {"message": "Khách đã trả lời. Không tự tạo thêm lời xác nhận."}
        order = next((o for o in self.database["orders"] if o["id"] == order_id), None)
        if order is None or not self.verified or order["customer_id"] != self.verified:
            return {"error": "confirmation_requires_verified_order"}
        if order_id not in question or not any(
            str(amount) == "".join(word for word in token if word.isdigit())
            for token in question.split()
        ):
            return {"error": "question_must_include_order_and_amount"}
        approval = (
            {"order_id": order_id, "amount": order["items"][0]["price"]}
            if self.case["slug"] != "declined"
            else None
        )
        self.message("user", self.case["reply"], approval)
        self.customer_replies += 1
        return {"message": self.case["reply"]}

    def snapshot(self):
        return {
            "case": self.case,
            "database": self.database,
            "transcript": self.transcript,
            "approvals": self.approvals,
            "verified": self.verified,
            "customer_replies": self.customer_replies,
        }

    @classmethod
    def restore(cls, snapshot):
        store = cls(snapshot["case"])
        for name in (
            "database",
            "transcript",
            "approvals",
            "verified",
            "customer_replies",
        ):
            setattr(store, name, snapshot[name])
        return store
