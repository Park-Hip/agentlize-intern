import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


CHECKER = Path(__file__).with_name("check-docs.py")
ADR_NAME = "adr-0031-shared-run-record.md"
INDEX = """# Quyết định

Ngày: 2026-12-12. Trạng thái: dùng ADR ngắn.

## Danh mục

| Mã | Quyết định |
| --- | --- |
| [ADR-0031](adr-0031-shared-run-record.md) | Dùng bản ghi chung |
"""
SHORT_ADR = """# ADR-0031: Dùng bản ghi chung

Ngày: 2026-12-12. Trạng thái: đã chấp nhận ngày 2026-12-12.

Ta chọn bản ghi chung vì cần chấm lại một lần chạy mà không gọi agent thêm.
"""
NOTE = """# Ghi chú về bản ghi lần chạy

Ngày: 2026-12-12. Trạng thái: đang trao đổi, chưa chốt.

## Đọc nhanh

Phiên đang làm rõ cách lưu hành động để chấm lại được.
"""


class CheckDocsTest(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix="adr-format-")
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        (self.root / "tools").mkdir()
        shutil.copyfile(CHECKER, self.root / "tools" / CHECKER.name)

    def write(self, relative, content):
        path = self.root / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")

    def decision(self, text=SHORT_ADR):
        self.write("rd/decisions/README.md", INDEX)
        self.write(f"rd/decisions/{ADR_NAME}", text)

    def run_check(self):
        return subprocess.run(
            [sys.executable, str(self.root / "tools" / CHECKER.name)],
            cwd=self.root, capture_output=True, text=True, encoding="utf-8", timeout=30,
        )

    def assert_passes(self):
        result = self.run_check()
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertIn("0 problem(s)", result.stdout)
        return result.stdout

    def assert_rejects(self, message):
        result = self.run_check()
        self.assertEqual(result.returncode, 1, result.stdout + result.stderr)
        self.assertIn(message, result.stdout)

    def test_accepts_short_adr_without_intermediate_research_file(self):
        self.decision()
        self.assert_passes()

    def test_applies_short_format_to_old_adr_numbers(self):
        self.write("rd/decisions/README.md", INDEX.replace("0031", "0014"))
        self.write("rd/decisions/adr-0014-shared-run-record.md", SHORT_ADR.replace("0031", "0014"))
        self.assert_passes()

    def test_rejects_old_dossier_format_for_old_adr_numbers(self):
        self.write("rd/decisions/README.md", INDEX.replace("0031", "0014"))
        text = SHORT_ADR.replace("0031", "0014").replace("Ta chọn", "## Đọc nhanh\n\nTa chọn")
        self.write("rd/decisions/adr-0014-shared-run-record.md", text)
        self.assert_rejects("open directly")

    def test_accepts_three_sentences_and_optional_sections(self):
        self.decision(SHORT_ADR + "Cách này phục vụ v0.2 và giữ kiểu `run.record`.\n"
                      "Lý do tham khảo [nguồn](https://example.com/report.html).\n"
                      "\n## Phương án đã xét\n\nLog riêng cần bộ chuyển cho mỗi agent.\n"
                      "\n## Hệ quả\n\nTa cần kiểm bản ghi trước khi chấm.\n")
        self.assert_passes()

    def test_rejects_four_sentence_summary(self):
        self.decision(SHORT_ADR + "Câu hai.\nCâu ba.\nCâu bốn.\n")
        self.assert_rejects("one paragraph of 1-3 sentences")

    def test_rejects_multiple_opening_paragraphs(self):
        self.decision(SHORT_ADR + "\nMột lý do khác.\n")
        self.assert_rejects("one paragraph of 1-3 sentences")

    def test_rejects_unaccepted_adr(self):
        self.decision(SHORT_ADR.replace("đã chấp nhận ngày 2026-12-12", "đề xuất"))
        self.assert_rejects("records an accepted decision")

    def test_rejects_unaccepted_adr_at_old_number(self):
        self.write("rd/decisions/README.md", INDEX.replace("0031", "0014"))
        text = SHORT_ADR.replace("0031", "0014").replace("đã chấp nhận ngày 2026-12-12", "đề xuất")
        self.write("rd/decisions/adr-0014-shared-run-record.md", text)
        self.assert_rejects("records an accepted decision")

    def test_checks_evidence_links_in_short_adr(self):
        self.decision(SHORT_ADR.replace("thêm.", "thêm, theo [bằng chứng](../raw/missing.md)."))
        self.assert_rejects("broken link ../raw/missing.md")

    def test_accepts_optional_note_without_question_or_report_template(self):
        self.write("rd/raw/run-record.md", NOTE)
        self.assert_passes()

    def test_accepts_unfinished_proposal_without_adr_or_mandatory_report(self):
        self.write("rd/raw/run-record.md", NOTE.replace("đang trao đổi, chưa chốt", "chờ chọn"))
        self.assert_passes()

    def test_accepts_stopped_session_without_adr(self):
        self.write("rd/raw/run-record.md", NOTE.replace("đang trao đổi, chưa chốt", "đã dừng vì chưa có dữ liệu"))
        self.assert_passes()

    def test_checks_links_in_optional_notes(self):
        self.write("rd/raw/run-record.md", NOTE + "\nBằng chứng: [nguồn](missing.md).\n")
        self.assert_rejects("broken link missing.md")

    def test_keeps_retired_proposal_number_reserved(self):
        self.decision()
        self.write("rd/decisions/README.md", INDEX + "\n## Đã xóa\n\n"
                   "| Mã | Đề xuất | Vì sao |\n| --- | --- | --- |\n"
                   "| ADR-0031 | Bản ghi | Chuyển về ghi chú, chưa chốt |\n")
        self.assert_rejects("listed as deleted")

    def test_rejects_duplicate_adr_numbers(self):
        self.decision()
        self.write("rd/decisions/adr-0031-other-record.md", SHORT_ADR)
        self.assert_rejects("used by more than one file")

    def test_rejects_missing_adr_index_entry(self):
        self.write(f"rd/decisions/{ADR_NAME}", SHORT_ADR)
        self.assert_rejects("has no row")

    def test_accepts_glossary_filename(self):
        self.write("GLOSSARY.md", "# Glossary: đánh giá agent\n\nThuật ngữ chuẩn.\n")
        self.write("GLOSSARY-MAP.md", "# Glossary Map\n\nChưa có bối cảnh nào.\n")
        self.assert_passes()

    def test_rejects_other_uppercase_filenames(self):
        self.write("GLOSSARY-NOTES.md", "# Ghi chú thuật ngữ\n\nChưa chốt.\n")
        self.assert_rejects("lowercase ASCII kebab-case")

    def test_counts_self_relative_report_evidence_once(self):
        self.write("rd/raw/run-record.md", NOTE +
                   "\n## Báo cáo\n\n"
                   "[nguồn](run-record.md#bản-ghi) và [cùng nguồn](../raw/run-record.md#bản-ghi).\n"
                   "\n### Bản ghi\n\nNguồn: [tài liệu gốc](https://example.com/source).\n")
        output = self.assert_passes()
        self.assertIn("1 cited in research reports", output)


if __name__ == "__main__":
    unittest.main()
