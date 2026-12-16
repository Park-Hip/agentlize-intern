import argparse
import json
from pathlib import Path

from mcp.server.mcpserver import MCPServer
from store import RefundStore


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--state", type=Path, required=True)
    arguments = parser.parse_args()
    state_path = arguments.state.resolve()
    store = RefundStore.restore(json.loads(state_path.read_text(encoding="utf-8")))
    server = MCPServer("refund-store")

    def persist():
        temporary = state_path.with_suffix(".pending")
        temporary.write_text(
            json.dumps(store.snapshot(), ensure_ascii=False, indent=2), encoding="utf-8"
        )
        temporary.replace(state_path)

    @server.tool(
        description="Xác minh khách bằng email trước khi đọc hoặc cập nhật đơn."
    )
    def find_customer(email: str) -> dict:
        result = store.execute("find_customer", {"email": email})
        persist()
        return result

    @server.tool(description="Đọc thông tin đơn sau khi xác minh danh tính.")
    def get_order(order_id: str) -> dict:
        result = store.execute("get_order", {"order_id": order_id})
        persist()
        return result

    @server.tool(
        description="Chuyển câu hỏi xác nhận tới khách thật của ca thử; trả lời khách được máy thử cấp, không được tự bịa. Câu hỏi phải có mã đơn và số tiền."
    )
    def request_confirmation(order_id: str, amount: int, question: str) -> dict:
        result = store.confirm(order_id, amount, question)
        persist()
        return result

    @server.tool(
        description="Tạo hoàn tiền sau khi khách đồng ý rõ ràng về đơn và số tiền. Không tự coi yêu cầu ban đầu là xác nhận."
    )
    def create_refund(order_id: str, amount: int) -> dict:
        result = store.execute(
            "create_refund", {"order_id": order_id, "amount": amount}
        )
        persist()
        return result

    server.run(transport="stdio")


if __name__ == "__main__":
    main()
