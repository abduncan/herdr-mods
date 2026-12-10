import importlib.util
import json
import sqlite3
import tempfile
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location("discover", Path(__file__).resolve().parent.parent / "mods" / "agent-tree" / "discover.py")
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

SID = "12345678-1234-1234-1234-123456789abc"
CHILD = "12345678-1234-1234-1234-123456789def"


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value))


class DiscoveryTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.home = Path(self.temp.name)

    def tearDown(self):
        self.temp.cleanup()

    def claude_fixture(self):
        root = self.home / ".claude-team"
        write(root / "sessions/123.json", {"pid": 123, "sessionId": SID, "cwd": "/project"})
        path = root / "projects/-project" / (SID + ".jsonl")
        write(path, {"type": "assistant", "effort": "high", "message": {"model": "claude-opus-5-5", "content": "SECRET"}})
        return path, {"address": "t1", "foreground": {"argv": ["claude"], "pid": 123}, "records": {"a123": {"state": "working", "title": "Review"}, "b123": {"state": "working", "title": "Run tests"}}}

    def test_claude_profile_exact_model_and_nested_effort(self):
        path, terminal = self.claude_fixture()
        directory = path.with_suffix("") / "subagents"
        write(directory / "agent-a123.meta.json", {"description": "Check search", "model": "sonnet", "effort": "medium", "parentAgentId": "a456"})
        write(directory / "agent-a123.jsonl", {"type": "assistant", "message": {"model": "claude-sonnet-5-5"}})
        found = module.discover([terminal], self.home)["t1"]
        self.assertEqual(found["model"], "claude-opus-5-5")
        self.assertEqual(found["effort"], "high")
        child = found["children"][0]
        self.assertEqual((child["model"], child["effort"], child["parentId"]), ("claude-sonnet-5-5", "medium", "a456"))
        self.assertEqual(found["children"][1]["kind"], "shell")
        self.assertNotIn("model", found["children"][1])
        self.assertNotIn("SECRET", json.dumps(found))

    def test_missing_session_still_returns_native_helpers(self):
        found = module.discover([{"address": "t1", "argv": ["claude"], "records": {"a123": {"state": "blocked", "title": "Review"}}}], self.home)["t1"]
        self.assertNotIn("model", found)
        self.assertEqual(found["children"][0]["status"], "blocked")

    def test_remote_pid_is_never_matched_locally(self):
        _, terminal = self.claude_fixture()
        terminal["address"] = "remote/t1"
        self.assertEqual(module.discover([terminal], self.home), {})

    def test_record_path_traversal_is_rejected(self):
        _, terminal = self.claude_fixture()
        terminal["records"] = {"../bad": {"state": "working"}}
        self.assertEqual(module.discover([terminal], self.home)["t1"]["children"], [])

    def test_invalid_live_tail_is_ignored(self):
        path, terminal = self.claude_fixture()
        with path.open("a") as stream:
            stream.write('\n{"partial":')
        self.assertEqual(module.discover([terminal], self.home)["t1"]["effort"], "high")

    def test_records_are_not_limited_to_128(self):
        terminal = {"address": "t1", "argv": ["claude"], "records": {"a" + str(i): {"state": "working", "title": "Review"} for i in range(140)}}
        self.assertEqual(len(module.discover([terminal], self.home)["t1"]["children"]), 140)

    def test_codex_only_currently_working_open_children(self):
        root = self.home / ".codex"
        root.mkdir()
        db = sqlite3.connect(root / "state_5.sqlite")
        db.executescript("CREATE TABLE threads(id TEXT,model TEXT,reasoning_effort TEXT,rollout_path TEXT,agent_path TEXT,agent_nickname TEXT); CREATE TABLE thread_spawn_edges(parent_thread_id TEXT,child_thread_id TEXT,status TEXT);")
        path = root / "sessions/child.jsonl"
        write(path, {"type": "event_msg", "payload": {"type": "task_started"}})
        db.execute("INSERT INTO threads VALUES(?,?,?,?,?,?)", (SID, "gpt-6.2-sol", "high", "", None, None))
        db.execute("INSERT INTO threads VALUES(?,?,?,?,?,?)", (CHILD, "gpt-6.2-astra", "xhigh", str(path), "/root/check_search", "Euler"))
        db.execute("INSERT INTO thread_spawn_edges VALUES(?,?,?)", (SID, CHILD, "open"))
        db.commit()
        terminal = {"address": "t1", "foreground": {"argv": ["codex", "resume", SID]}}
        found = module.discover([terminal], self.home)["t1"]
        self.assertEqual(found["model"], "gpt-6.2-sol")
        self.assertEqual(found["children"][0]["effort"], "xhigh")
        self.assertEqual(found["children"][0]["title"], "check search")
        self.assertEqual(found["children"][0]["source"], "codex")
        with path.open("a") as stream:
            stream.write('\n' + json.dumps({"type": "event_msg", "payload": {"type": "task_complete"}}))
        self.assertEqual(module.discover([terminal], self.home)["t1"]["children"], [])
        db.close()


if __name__ == "__main__":
    unittest.main()
