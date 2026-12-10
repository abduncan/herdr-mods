import json
import os
import sqlite3
import tempfile
import unittest
from pathlib import Path

import sys
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "mods" / "agent-tree"))
import details  # noqa: E402

SID = "12345678-1234-1234-1234-123456789abc"
CHILD = "12345678-1234-1234-1234-123456789def"


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value))


class OutputTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.home = Path(self.temp.name)
        root = self.home / ".claude"
        write(root / "sessions/123.json", {"pid": 123, "sessionId": SID, "cwd": "/project"})
        self.parent = root / "projects/-project" / (SID + ".jsonl")
        write(self.parent, {})
        self.directory = self.parent.with_suffix("") / "subagents"
        self.terminal = {"address": "t1", "argv": ["claude"], "foreground": {"argv": ["claude"], "pid": 123}, "records": {"b123": {"state": "working"}}}

    def tearDown(self):
        self.temp.cleanup()

    def test_own_transcript_omits_thinking_and_raw_tool_input(self):
        path = self.directory / "agent-a123.jsonl"
        path.parent.mkdir(parents=True)
        rows = [{"type": "assistant", "message": {"content": [{"type": "thinking", "thinking": "PRIVATE"}, {"type": "text", "text": "Found the bug."}, {"type": "tool_use", "name": "Bash", "input": {"command": "SECRET", "description": "Run tests"}}]}}, {"type": "user", "message": {"content": [{"type": "tool_result", "content": "7 passed"}]}}]
        path.write_text("\n".join(map(json.dumps, rows)))
        found = details.details(self.terminal, "a123", home=self.home)
        self.assertIn("Found the bug.", found["text"])
        self.assertIn("7 passed", found["text"])
        self.assertNotIn("PRIVATE", found["text"])
        self.assertNotIn("SECRET", found["text"])

    def test_blocks_preserve_message_markdown_and_separate_tool_output(self):
        rows = [{"type": "assistant", "message": {"content": [
            {"type": "text", "text": "## Findings\n**Ready** to ship."},
            {"type": "tool_use", "name": "Bash", "input": {"description": "Run tests", "command": "SECRET"}}]}},
            {"type": "user", "message": {"content": [{"type": "tool_result", "content": "7 passed"}]}}]
        blocks = details.claude_blocks(rows)
        self.assertEqual([item["kind"] for item in blocks], ["message", "tool", "output"])
        self.assertTrue(blocks[0]["text"].startswith("## Findings"))
        self.assertEqual(blocks[1]["label"], "Tool · Bash")
        self.assertNotIn("SECRET", json.dumps(blocks))
        self.assertEqual(blocks[2]["text"], "7 passed")

    def test_block_tail_keeps_labels_and_latest_message(self):
        blocks = [details.block("Task", "x" * 60000), details.block("Assistant", "Latest result")]
        bounded = details.bounded_blocks(blocks)
        self.assertEqual(bounded[-1]["text"], "Latest result")
        self.assertEqual(bounded[0]["label"], "Task")
        self.assertLessEqual(sum(len(item["text"]) for item in bounded), details.TEXT_LIMIT)

    def test_markdown_read_uses_file_content_without_line_gutter(self):
        rows = [{"type": "user", "toolUseResult": {"file": {"filePath": "/project/README.md", "content": "## What this does\n\n1. **Run** the analysis\n2. View `results`"}}, "message": {"content": [{"type": "tool_result", "tool_use_id": "read1", "content": "1  ## What this does\n2  \n3  1. **Run** the analysis"}]}}]
        item = details.claude_blocks(rows)[0]
        self.assertEqual(item["kind"], "markdown")
        self.assertEqual(item["label"], "README.md")
        self.assertTrue(item["text"].startswith("## What this does"))
        self.assertIn("1. **Run**", item["text"])

    def test_read_provenance_strips_gutter_but_keeps_markdown_list_numbers(self):
        rows = [{"type": "assistant", "message": {"content": [{"type": "tool_use", "id": "r1", "name": "Read", "input": {"file_path": "/project/guide.md"}}]}}, {"type": "user", "message": {"content": [{"type": "tool_result", "tool_use_id": "r1", "content": "     1→## Guide\n     2→1. First\n     3→2. Second"}]}}]
        item = details.claude_blocks(rows)[-1]
        self.assertEqual(item["kind"], "markdown")
        self.assertEqual(item["text"], "## Guide\n1. First\n2. Second")

    def test_source_reads_get_language_but_command_logs_stay_literal(self):
        item = details.file_block("/project/main.py", "def main():\n    return 1")
        self.assertEqual((item["kind"], item["language"]), ("output", "python"))
        logs = details.claude_blocks([{"type": "user", "message": {"content": [{"type": "tool_result", "content": "## This is literal command output"}]}}])
        self.assertEqual(logs[0]["kind"], "output")

    def test_path_traversal_and_remote_are_rejected(self):
        self.assertIn("error", details.details(self.terminal, "../../bad", home=self.home))
        self.terminal["address"] = "other/t1"
        self.assertIn("error", details.details(self.terminal, "a123", home=self.home))

    def test_missing_output_is_explicit(self):
        self.assertIn("error", details.details(self.terminal, "a123", home=self.home))

    def test_symlink_cannot_escape_session(self):
        self.directory.mkdir(parents=True)
        outside = self.home / "outside.jsonl"
        write(outside, {"type": "assistant", "message": {"content": "WRONG SESSION"}})
        (self.directory / "agent-a123.jsonl").symlink_to(outside)
        found = details.details(self.terminal, "a123", home=self.home)
        self.assertIn("error", found)
        self.assertNotIn("WRONG SESSION", found["text"])

    def test_subagent_directory_symlink_cannot_escape_session(self):
        outside = self.home / "other-session"
        outside.mkdir()
        write(outside / "agent-a123.jsonl", {"type": "assistant", "message": {"content": "WRONG SESSION"}})
        self.directory.parent.mkdir(parents=True)
        self.directory.symlink_to(outside)
        found = details.details(self.terminal, "a123", home=self.home)
        self.assertIn("error", found)

    def test_shell_own_output_is_bounded(self):
        root = self.home / "tmp"
        directory = root / ("claude-" + str(os.getuid())) / "-project" / SID / "tasks"
        directory.mkdir(parents=True)
        (directory / "b123.output").write_text("x" * 600000 + "TAIL")
        found = details.details(self.terminal, "b123", home=self.home, temp_roots=[root])
        self.assertEqual(found["kind"], "shell")
        self.assertTrue(found["truncated"])
        self.assertTrue(found["text"].endswith("TAIL"))
        self.assertLessEqual(len(found["text"]), details.TEXT_LIMIT)

    def test_codex_requires_descendant_ownership(self):
        root = self.home / ".codex"
        root.mkdir()
        path = root / "sessions/child.jsonl"
        write(path, {"type": "response_item", "payload": {"type": "message", "role": "assistant", "content": [{"type": "output_text", "text": "Reviewed search"}]}})
        connection = sqlite3.connect(root / "state_5.sqlite")
        connection.executescript("CREATE TABLE threads(id TEXT,rollout_path TEXT); CREATE TABLE thread_spawn_edges(parent_thread_id TEXT,child_thread_id TEXT,status TEXT);")
        connection.execute("INSERT INTO threads VALUES(?,?)", (CHILD, str(path)))
        connection.commit()
        terminal = {"address": "t1", "foreground": {"argv": ["codex", "resume", SID]}}
        self.assertIn("error", details.details(terminal, CHILD, "codex", self.home))
        connection.execute("INSERT INTO thread_spawn_edges VALUES(?,?,?)", (SID, CHILD, "closed"))
        connection.commit()
        self.assertIn("Reviewed search", details.details(terminal, CHILD, "codex", self.home)["text"])
        connection.close()


if __name__ == "__main__":
    unittest.main()
