// The agent-runs Python helper, shipped inside the mod so a renamed folder still finds it.
export const RUNS_PY = String.raw`# Prints JSON: the Claude session behind process <pid>, its sub-agents and workflows.
# Runs on the machine the agent is on (sent with 'python3 -c'), reads ~/.claude only.
import glob, json, os, re, sys, time

HOME = os.path.expanduser("~/.claude")
ACTIVE_S = 600  # an unfinished agent silent longer than this is "stopped"
SID = re.compile(r"[A-Za-z0-9_-]{1,128}")


def load(path):
    try:
        with open(path) as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def tail(path, size=262144):
    """Model and last tool from the end of a transcript."""
    model = tool = None
    try:
        with open(path, "rb") as f:
            f.seek(0, 2)
            f.seek(max(0, f.tell() - size))
            lines = f.read().split(b"\n")
    except OSError:
        return None, None
    for raw in reversed(lines):
        if b'"assistant"' not in raw:
            continue
        try:
            r = json.loads(raw)
        except ValueError:
            continue
        if r.get("type") != "assistant":
            continue
        m = r.get("message") or {}
        name = m.get("model")
        if name and name != "<synthetic>":
            model = model or name
        for c in m.get("content") or []:
            if not tool and isinstance(c, dict) and c.get("type") == "tool_use":
                tool = c.get("name")
        if model and tool:
            break
    return model, tool


def agent(meta_path, done_ids=(), failed_ids=(), ended=False, final={}):
    meta = load(meta_path) or {}
    log = meta_path[: -len(".meta.json")] + ".jsonl"
    aid = os.path.basename(log)[len("agent-"):-len(".jsonl")]
    try:
        st = os.stat(log)
        last, born = st.st_mtime, getattr(st, "st_birthtime", st.st_ctime)
    except OSError:
        last = born = os.path.getmtime(meta_path)
    model, tool = tail(log)
    state_final = final.get(aid)
    if state_final in ("error", "failed", "killed") or aid in failed_ids:
        state = "failed"
    elif state_final == "done" or aid in done_ids or meta.get("finished"):
        state = "done"
    elif state_final == "cancelled":
        state = "stopped"
    elif ended or time.time() - last > ACTIVE_S:
        state = "stopped"
    else:
        state = "running"
    return {
        "id": aid,
        "label": meta.get("description") or meta.get("agentType") or aid,
        "type": meta.get("agentType"),
        "phase": meta.get("workflowPhase"),
        "model": model or meta.get("model"),
        "state": state,
        "tool": tool,
        "start": born,
        "last": last,
    }


def main(pid):
    s = load(os.path.join(HOME, "sessions", "%d.json" % pid))
    if not isinstance(s, dict):
        return {"error": "No Claude Code session record for this agent."}
    sid = s.get("sessionId")
    if not isinstance(sid, str) or not SID.fullmatch(sid):
        return {"error": "No Claude Code session record for this agent."}
    found = glob.glob(os.path.join(HOME, "projects", "*", sid + ".jsonl"))
    if not found:
        return {"session": sid, "model": None, "groups": []}
    root = found[0][: -len(".jsonl")]
    groups = []

    direct = [agent(p) for p in glob.glob(os.path.join(root, "subagents", "agent-*.meta.json"))]
    if direct:
        direct.sort(key=lambda a: (a["state"] != "running", -a["start"]))
        groups.append({"id": "direct", "name": "Sub-agents", "agents": direct[:40], "total": len(direct)})

    for d in glob.glob(os.path.join(root, "subagents", "workflows", "wf_*")):
        rid = os.path.basename(d)
        rec = load(os.path.join(root, "workflows", rid + ".json")) or {}
        done, failed = set(), set()
        try:
            with open(os.path.join(d, "journal.jsonl")) as f:
                for line in f:
                    try:
                        j = json.loads(line)
                    except ValueError:
                        continue
                    if j.get("type") == "result":
                        done.add(j.get("agentId"))
                    elif j.get("type") in ("error", "failed"):
                        failed.add(j.get("agentId"))
        except OSError:
            pass
        final = {}
        progress = rec.get("workflowProgress")
        if isinstance(progress, list):
            for e in progress:
                if isinstance(e, dict) and e.get("type") == "workflow_agent" and isinstance(e.get("agentId"), str):
                    final[e["agentId"]] = e.get("state")
        name = rec.get("workflowName")
        if not name:
            for p in glob.glob(os.path.join(root, "workflows", "scripts", "*-" + rid + ".js")):
                name = re.sub("-" + re.escape(rid) + r"\.js$", "", os.path.basename(p))
        # A resumed run keeps its id: an old end record must not hide live agents.
        metas = glob.glob(os.path.join(d, "agent-*.meta.json"))
        rec_path = os.path.join(root, "workflows", rid + ".json")
        newest = max([os.path.getmtime(p) for p in metas] or [0])
        ended = os.path.exists(rec_path) and os.path.getmtime(rec_path) >= newest
        agents = [agent(p, done, failed, ended, final) for p in metas]
        agents.sort(key=lambda a: a["start"])
        if agents:
            groups.append({"id": rid, "name": name or rid, "agents": agents, "total": len(agents)})

    groups.sort(key=lambda g: (not any(a["state"] == "running" for a in g["agents"]),
                               -max(a["last"] for a in g["agents"])))
    return {"session": sid, "model": tail(found[0])[0], "now": time.time(),
            "groups": groups[:15], "groupsTotal": len(groups)}


print(json.dumps(main(int(sys.argv[1]))))
`;
