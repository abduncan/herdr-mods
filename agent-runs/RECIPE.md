# Sub-agents

A floating window that lists one Claude Code agent's sub-agents and workflow
runs, and the model each one runs on. You open it from the command palette for
the focused agent, or another mod opens it for a given agent. Each row shows
whether a sub-agent is running, done, failed or stopped, what it is doing, its
model as a colored chip, and how long it ran. It updates every 4 seconds. It
only reads; it changes nothing.

![Sub-agents](preview.png)

## What you see

A window 480 × 520 px on the `popover` color, base text 13px. Top to bottom:

1. **Title bar.** 40px tall, 12px side padding, 8px gaps, a 1px `border` line
   under it. Left to right:
   - The title, semibold, `foreground`, cut with an ellipsis: the `title` prop
     if one was given, else the agent's space and tab names joined by " · ",
     else its address.
   - The machine name, 10.5px `dim`, only when the agent is on another machine.
   - The session's own model as a chip (see below).
   - "✕", `dim`, 6px side padding, 5px corners. On hover: `hover` background,
     `foreground` text.
2. **Note line.** Only when there is something to say. 12px padding, 12px
   `dim` text.
3. **List.** Fills the rest. 6px padding, 1px gaps, scrolls vertically, with a
   scrollbar that shows on hover. It holds groups: "Sub-agents" for the ones
   the agent started itself, then one group per workflow run, named after the
   workflow.

**Group header.** 8px side and 5px top/bottom padding, 7px corners, `hover`
background on hover. Two lines:
- A chevron (down when open, right when closed), 12px `dim`. The group name,
  12.5px semibold `foreground`, cut with an ellipsis. On the right, 11px, a
  summary such as "2 running · 1 failed · 12 total" (running and failed only
  when not zero). It is `working` while anything runs, else `dim`.
- Indented 18px, 11px `dim`: how many run on each model, such as
  "3× Opus 4.6   2× Haiku 4.5" (three spaces apart).

**Agent row.** 36px tall, 8px side padding, 8px gaps, 7px corners, `hover`
background on hover. Left to right:
- The status mark in a 14px slot.
- Two lines. The label (the sub-agent's description), 12.5px, `foreground`
  while running, else `muted`. Under it, 10.5px `dim`: the workflow phase, the
  agent type and, while running, the tool it last called, joined by " · ".
  Missing parts are left out.
- The model chip.
- The duration, 30px wide, 11px `dim`: "<1m", "12m", "3h", "2d".

**Model chip.** 18px tall, 6px side padding, 5px corners, 10.5px semibold.
The text is the family and version from the model id: `claude-opus-4-6` →
"Opus 4.6", `claude-haiku-4-5-20251001` → "Haiku 4.5". Its color: Fable
`#c58af9`, Opus `#e8a15a`, Sonnet `#6cb6ff`, Haiku `#7fc98f`, anything else
`muted`. The background is that color with alpha `22` (about 13%). An id it
can't read shows its last `/` part, cut to 18 characters; no id shows "?".

## How it behaves

- **Opening.** The palette entry "Sub-agents and workflows (focused agent)"
  (also found by "workflow", "model", "subagent") opens it for the focused
  agent. Running the entry again closes it. Another mod can open it for any
  agent with `props.agent`, and give it a `props.title`.
- **One agent.** The window stays on the agent it opened for. It does not
  follow focus. Opening it again replaces it, in the spot it was dropped.
- **Moving and closing.** Drag anywhere to move it. "✕" closes it.
- **Updates.** It reads the session at once, then every 4 seconds. If a read
  is still going, that tick is skipped.
- **Notes.** "Focus an agent first." when there is no agent. "Reading…" until
  the first read. "No sub-agents or workflows in this session yet." when the
  session has none. Errors show here too: "Claude isn't running in this
  terminal." (nothing in the foreground), "No Claude Code session record for
  this agent." (the foreground program is not a Claude Code session), the last
  line of Python's error output, or "Couldn't read the session."
- **Status marks.**
  - Running: a ring spinner, 12px, `working`, one turn every 900 ms. The
    duration counts from start to now.
  - Done: a 7px dot in `done`.
  - Failed: a 7px dot in `blocked`.
  - Stopped: a 7px hollow ring, 1.5px `dim` border.
  - When not running, the duration is from start to the last write.
- **What sets the status.** Failed: the ended run's record lists it as
  error, failed or killed. Done: the record lists it as done, the journal
  logged its result, or Claude Code marked it finished. Stopped: the record
  lists it as cancelled, its workflow run has ended, or its transcript has
  been silent for 10 minutes. Otherwise: running. A run still going has no
  record yet, so a sub-agent that fails mid-run shows as running or stopped
  until the run ends.
- **Order.** Groups with something running come first, then the most recently
  active. Inside a group, running rows come first. After that, "Sub-agents" is
  newest first and workflow groups are in start order.
- **Folding.** Click a header to open or close its group. Groups with
  something running start open, and so does the top group. A click choice
  holds until the window closes.

## Built from

- One folder, `mods/agent-runs/`: `mod.json`, `main.js`, `runs-helper.js`. No layout,
  no `keys.json`, no art of its own.
- `mod.json`:
  ```json
  { "place": "none", "title": "Sub-agents",
    "palette": [{ "title": "Sub-agents and workflows (focused agent)",
      "command": "mod.open", "args": { "name": "agent-runs" },
      "words": "workflow model subagent" }],
    "overlay": { "kind": "window", "width": 480, "height": 520, "key": "agent-runs" } }
  ```
- Opened by another mod:
  `openOverlay({ mod: "agent-runs", kind: "window", key: "agent-runs", width: 480, height: 520, props: { agent, title } })`.
- `props`: `agent` (a terminal address, `t7` or `machine/t7`), `title`
  (optional header text), `overlay` (set by Herdr, passed to `closeOverlay`).
- `main.js`: a `View` from `gpui-kit` with `div` and `svg`; `v_flex` and
  `h_flex` from `gpui-base`. From `herdr`: `props`, `focused`, `agents`,
  `checking`, `hc`, `exec`, `closeOverlay`, `theme`.
- `init`: the address is `props().agent ?? focused().agent`. Return before any
  timer when `checking()`. Else `cx.timer.every(4000, …)` plus one read now.
  Each read runs in `cx.spawn` behind a busy flag:
  1. `hc(["get", address, "--json"])` → `foreground.pid`.
  2. The helper's source: `import { RUNS_PY } from "./runs-helper.js"`.
  3. `exec("python3", ["-c", RUNS_PY, String(pid)], { on: machine, timeout: 20000 })`.
     `machine` is the part of the address before `/`, else null (this machine).
  4. Parse stdout as JSON. An `error` field becomes the note.
- The title falls back through `agents()` (find by `address`, then
  `space_name` and `tab_name`).
- `runs-helper.js` holds the Python as `` export const RUNS_PY = String.raw`…` ``
  (Python 3, standard library only). It takes the pid and prints
  `{session, model, now, groupsTotal, groups: [{id, name, total, agents: [{id, label, type, phase, model, state, tool, start, last}]}]}`
  or `{error}`. It reads, under `~/.claude` on the agent's machine:
  - `sessions/<pid>.json` → `sessionId`. A record that isn't an object, or a
    `sessionId` not matching `[A-Za-z0-9_-]{1,128}`, gives `{error}`.
  - `projects/*/<sessionId>.jsonl`: the main transcript. Its path without
    `.jsonl` is the session folder.
  - `<session>/subagents/agent-*.meta.json` and the `.jsonl` beside each: the
    direct sub-agents. Meta fields: `description`, `agentType`,
    `workflowPhase`, `model`, `finished`.
  - `<session>/subagents/workflows/wf_*/agent-*.meta.json` and that folder's
    `journal.jsonl` (lines `{type, agentId}`; `result` is done).
  - `<session>/workflows/<run id>.json`, written when the run ends:
    `workflowName`, and `workflowProgress` entries `{type: "workflow_agent",
    agentId, state}`. The last state per agent wins: `error`, `failed` and
    `killed` are failed, `done` is done, `cancelled` is stopped. Its modified
    time, if not older than the newest agent meta, means the run ended.
  - `<session>/workflows/scripts/<name>-<run id>.js`: the name when the
    record has none. Else the run id is the name.
  - The last 256 KiB of each transcript: the newest `"type": "assistant"`
    line's `message.model` (not `<synthetic>`) and the newest `tool_use` name.
    The model falls back to the meta `model`. The header chip is the same read
    on the main transcript.
  - `start` is the transcript's birth time (`st_birthtime`, else `st_ctime`);
    `last` is its modified time. Silent over 600 s and unfinished is
    "stopped".
- Icons from the shipped `workspace-chrome` mod:
  `mods/workspace-chrome/spinner.svg` (with `.spin(900)`), `chevron-down.svg`,
  `chevron-right.svg`.
- Theme tokens: `popover`, `border`, `foreground`, `muted`, `dim`, `hover`,
  `working`, `done`, `blocked`.

## Watch out

- **It runs programs and reads outside its folder.** Every 4 seconds while
  open it runs `hc get` and `python3`. The helper reads `~/.claude` on the
  agent's machine. It writes nothing and makes no network requests of its
  own; for an agent on another machine, Herdr's `exec` runs `python3` there.
- **Claude Code's record formats are internal.** The session records,
  transcripts, sub-agent meta files and workflow journals are not a public
  format. A Claude Code update can move or rename them and break this mod,
  sometimes quietly (a wrong status instead of an error).
- It needs `python3` on the agent's machine.
- The Python goes over as `python3 -c`, so it must stay one self-contained
  script. It lives in a JS module imported relatively, so renaming the folder
  doesn't break it (change the palette entry in `mod.json` too). The module is
  a `String.raw` template: no backtick and no `${` in the Python.
- Claude Code only. The palette entry does not check the program; anything
  else gets "No Claude Code session record for this agent." The session record
  is keyed by Claude Code's own pid, so Claude must be the terminal's
  foreground program.
- `focused().agent` is the agent an agent block would show: the last one
  picked with `agent.focus` or `agent.select`, else the focused pane's agent.
  It is not always the pane in front of you.
- Stop mouse-down on "✕" (`on_mouse_down("left", …)` with
  `cx.stop_propagation()`), or the press drags the window. Clickable and
  scrolling elements need an `.id(…)`.
- Spin with `.spin(900)`, never a redraw timer. Guard the timer with
  `checking()` so `herdr-app check` runs no Python.
- Limits: at most 15 groups; past that a dim "N older runs not shown" line
  ends the list. "Sub-agents" lists at most 40 rows (running, then newest),
  ending in a dim "Showing 40 of N" line; its "total" counts all of them, its
  model mix only the 40 listed. Workflow groups are not capped. Each read opens the last 256 KiB of
  every sub-agent transcript in the session, listed or not. `exec` times out
  at 20 s.
- After a failed read, the last list stays on screen under the error note.
- A sub-agent busy on one long tool call (over 10 minutes with no transcript
  write) shows as stopped.
- Where Python gives no file birth time (often Linux), `start` falls back to
  `st_ctime`, which moves on every write, so durations there read short.
- Model names parse `claude-<family>-<major>[-<minor>]`. Older ids such as
  `claude-3-5-sonnet-…` show raw text in `muted`.
- The chip background appends `22` to the color, so theme colors must be
  `#rrggbb`.

## Done when

- `herdr-app check` passes for `agent-runs` and starts no `python3`.
- The palette lists "Sub-agents and workflows (focused agent)", and typing
  "workflow" finds it.
- With a Claude Code agent focused, the entry opens a 480 × 520 window titled
  with that agent's space and tab, with its model chip. Running the entry again
  closes it.
- A session with no sub-agents shows "No sub-agents or workflows in this
  session yet."
- Start a sub-agent there: within about 4 seconds an open "Sub-agents" group
  shows a spinning row with its tool, model chip and a growing duration. When
  it finishes, the spinner turns into a `done` dot.
- Run a workflow: a group named after it appears, with phases on the rows and
  the per-model mix under its name.
- Clicking a group header folds it and flips the chevron.
- A session with more than 40 direct sub-agents ends the open "Sub-agents"
  group with a dim "Showing 40 of N" line.
- A finished workflow whose record marks an agent `error` or `killed` shows
  that row with a `blocked` dot and "1 failed" in the group header.
- For an agent on another machine, the machine name shows in the title bar and
  the rows fill in.
- Opened (with `props.agent`) on a terminal not running Claude Code, it shows
  "No Claude Code session record for this agent."
- Dragged and reopened, the window comes back where it was dropped.
- Nothing under `~/.claude` changes while it is open.
