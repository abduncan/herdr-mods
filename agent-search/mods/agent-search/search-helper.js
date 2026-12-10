// The agent-search Python helper, shipped inside the mod so a renamed folder still finds it.
export const SEARCH_PY = String.raw`# Searches what was said in Claude Code sessions: the user's and Claude's messages,
# not tool output. Runs on the machine the agents are on (sent with 'python3 -c').
#   argv: <query> <pid,pid,...>
# Prints JSON: { "<pid>": { "count": n, "hits": [{ts, role, before, match, after}] } }.
# Reads ~/.claude; writes only its own text index in ~/.cache/herdr-agent-search,
# updated from where it left off, so a search reads new transcript lines only.
import fcntl, glob, json, os, re, sys, time

HOME = os.path.expanduser("~/.claude")
CACHE = os.path.expanduser("~/.cache/herdr-agent-search/v3")
HITS = 3        # shown per agent
BEFORE = 36     # characters of context before the match
AFTER = 220     # and after
REMINDER = re.compile(r"<system-reminder>.*?</system-reminder>", re.S)
TAG = re.compile(r"</?[a-z][a-z0-9_-]*(?:\s[^>]*)?>")
SID = re.compile(r"[A-Za-z0-9_-]{1,128}")
# User-role messages Claude Code writes itself, by how they start: who to show as saying them.
SOURCES = (("<task-notification", "task"), ("<bash-input", "shell"), ("<bash-stdout", "shell"), ("<bash-stderr", "shell"))
NOISE = ("<command-name>", "<local-command-", "<command-message>", "[Request interrupted",
         "This session is being continued from a previous conversation")


def load(path):
    try:
        with open(path) as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def text_of(r):
    """(role, text) of a message worth searching, else None."""
    t = r.get("type")
    if t not in ("user", "assistant") or r.get("isMeta") or r.get("isSidechain") or r.get("isCompactSummary"):
        return None
    c = (r.get("message") or {}).get("content")
    if isinstance(c, str):
        s = c
    elif isinstance(c, list):
        s = "\n".join(x.get("text", "") for x in c if isinstance(x, dict) and x.get("type") == "text")
    else:
        return None
    s = REMINDER.sub("", s).strip()
    if not s or s.startswith(NOISE):
        return None
    role = next((who for start, who in SOURCES if s.startswith(start)), t) if t == "user" else t
    if role != t:
        s = TAG.sub(" ", s).strip()
    return (role, s) if s else None


def index(transcript, sid):
    """The session's messages as [ts, role, text], brought up to date."""
    os.makedirs(CACHE, exist_ok=True)
    data, pos = os.path.join(CACHE, sid + ".jsonl"), os.path.join(CACHE, sid + ".pos")
    try:
        size = os.path.getsize(transcript)
    except OSError:
        return []
    at = 0
    try:
        with open(pos) as f:
            at = int(f.read().strip() or 0)
    except (OSError, ValueError):
        pass
    if at > size or not os.path.exists(data):
        at = 0
        open(data, "w").close()
    if at < size:
        added = []
        with open(transcript, "rb") as f:
            f.seek(at)
            chunk = f.read()
        end = chunk.rfind(b"\n") + 1  # complete lines only; the rest is read next time
        for raw in chunk[:end].split(b"\n"):
            if b'"type":"user"' not in raw and b'"type":"assistant"' not in raw:
                continue
            if b'"tool_result"' in raw and b'"type":"text"' not in raw:
                continue
            try:
                r = json.loads(raw)
            except ValueError:
                continue
            got = text_of(r)
            if got:
                added.append(json.dumps([r.get("timestamp"), got[0], got[1]]))
        if added:
            with open(data, "a") as f:
                f.write("\n".join(added) + "\n")
        with open(pos, "w") as f:
            f.write(str(at + end))
    out = []
    with open(data) as f:
        for line in f:
            try:
                row = json.loads(line)
            except ValueError:
                continue
            if isinstance(row, list) and len(row) == 3 and isinstance(row[2], str):
                out.append(row)
    return out


def snippet(text, at, length):
    flat = lambda s: re.sub(r"\s+", " ", s)
    start = max(0, at - BEFORE)
    before = flat(text[start:at]).lstrip()
    if start > 0:
        before = "…" + before
    return before, flat(text[at:at + length]), flat(text[at + length:at + length + AFTER]).rstrip()


def search(query, pids):
    terms = [t for t in query.lower().split() if t]
    out = {}
    for pid in pids:
        try:
            s = load(os.path.join(HOME, "sessions", "%s.json" % pid))
            if not isinstance(s, dict):
                continue
            sid = s.get("sessionId")
            if not isinstance(sid, str) or not SID.fullmatch(sid):
                continue
            found = glob.glob(os.path.join(HOME, "projects", "*", sid + ".jsonl"))
            if not found:
                continue
            msgs = index(found[0], sid)
            if not terms:
                out[pid] = {"count": 0, "hits": [], "messages": len(msgs)}
                continue
            count, hits = 0, []
            for ts, role, text in reversed(msgs):
                low = text.lower()
                if not all(t in low for t in terms):
                    continue
                count += 1
                if len(hits) < HITS:
                    at = low.find(terms[0])
                    b, m, a = snippet(text, at, len(terms[0]))
                    hits.append({"ts": ts, "role": role, "before": b, "match": m, "after": a})
            if count:
                out[pid] = {"count": count, "hits": hits}
        except Exception:
            continue
    return out


start = time.time()
os.makedirs(CACHE, exist_ok=True)
with open(os.path.join(CACHE, ".lock"), "w") as lock:
    fcntl.flock(lock, fcntl.LOCK_EX)  # two windows searching at once must not both append
    result = search(sys.argv[1], [p for p in sys.argv[2].split(",") if p.isdigit()])
print(json.dumps({"agents": result, "ms": int((time.time() - start) * 1000)}))
`;
