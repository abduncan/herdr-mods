# Agents view

An Agents sidebar that shows each agent with its helpers nested under it as a tree: the terminals it started, Claude Code's sub-agents and background shells, and Codex sub-agents while they work. Under each name it shows the model and reasoning effort, when the session's own files say so. Click a helper that lives inside an agent's terminal to read its output in a window that keeps up as it works. A companion notice mod puts the task's name first in "finished" and "needs you" notices.

![Agents view](preview.png)

## What you see

**Sidebar.** Fills the Agents block on `chrome`, with a 1px `border` line on top. Top to bottom:

1. **Header.** 40px tall, 16px side padding, 6px top padding, 6px gaps. "Agents" in 12px medium `muted`. Then the counts in 11px `dim`: "3 · 5 helpers". At the right, the sort button: a 13px clock icon while sorted by priority (tooltip "Group by space"), a layers icon while grouped by space (tooltip "Sort by priority").
2. **Controls.** 10px side padding, 6px bottom padding. "Active only" on the left; when on, its text is `accent` with an 11px check before it. "Collapse all" or "Expand all" on the right. Every control, the sort button too: 24px tall, 6px side padding, 4px gaps, 4px corners, 11px `muted`; on hover, `hover` background and `foreground` text.
3. **"Metadata unavailable · Retry"**, a control of the same style, only after a failed read. Its tooltip is the error.
4. **List.** The rest, 8px side padding, scrollbar always shown. With no rows: "No agents reporting status" (or "No active agents"), 12px `muted`, 8px padding.

**Group heading.** 30px tall, 8px side and top padding, 6px gaps, 11.5px medium: the name, then how many top-level rows it holds. By priority: "Pinned" in `idle`, "Needs you" in `blocked`, "Done" in `done`, "Working" in `working`, "Idle" in `idle`. By space: "Pinned", then each space's name, all in `idle`. A folded group adds an 11px right chevron after the count.

**Row.** 45px tall, 8px side padding, 8px gaps, 6px corners. `selected` background for the focused agent or the helper last clicked; `hover` on hover. Left to right:

- Helpers only: an indent (depth × 16px − 8px, depth capped at 8) ending in an 8 × 23px elbow drawn with 1px `border` left and bottom lines.
- A 12px fold slot: a 12px chevron, down when open and right when folded, `dim`, `foreground` on hover. Empty without helpers.
- Top-level rows: the program's 14px icon (one-color icons tinted `foreground`; none gives a `dim` layers icon). Helpers with no helpers of their own: a 12px `dim` icon, terminal for shells, layers for the rest.
- The title in 13px medium: `accent` when selected, `muted` when idle, else `foreground`. Under it, 12px `muted`: model and effort ("Opus 4.6 · high"), or "Shell" for a background shell. One line when there is neither.
- Top-level rows with helpers: a badge counting every helper below, 16px tall, at least 16px wide, 4px side padding, 4px corners, 1px `border`, 11px `muted`, tooltip "5 helpers".
- The status mark, in a 14 × 18px slot.
- Tooltip: title · model · space · address, plus "View helper output" on helpers inside a terminal.

**Titles.** An agent shows its pane name; else its tab name, unless that is only a number or the program's name; else its terminal title without leading status marks (`[ ! ] `, `[ . ] `, ✋, ⏳, ✦, a braille spinner), unless that is the address, the program's name or a path; else its space name. A nested terminal that is not an agent shows its name, else its title, else its program's name. A Claude Code sub-agent shows its description, else its record's title; a background shell, its record's title. A Codex sub-agent shows the last part of its agent path with `_` as spaces, else its nickname, else its thread id.

**Model text.** `claude-opus-4-6` → "Opus 4.6", `claude-haiku-4-5-20251001` → "Haiku 4.5", `gpt-6.2-sol` → "GPT-6.2 Sol". Effort shows as written: `none`, `minimal`, `low`, `medium`, `high`, `xhigh`, `max` or `ultra`.

**Narrow sidebar.** Under 160px wide there is no header, no controls, no Retry and no empty text. Each top-level agent is one centered 28px row: its number (12px `muted`, from 1) and its status mark. The tooltip is its title.

**Helper window.** 760 × 580px on `surface`, 10px corners.

- Header: 16px padding, 6px gaps, a 1px `border` line under it. The title in 15px semibold, cut with an ellipsis, and a close button with a 14px ✕ icon. Under it, 12px `muted`: model · effort, then the status word in its status color: "Working", "Needs you", "Done", "Idle", or "Status not reported" in `dim`.
- Output: scrolls, 16px padding. Each block is a label in 11.5px medium, then its text, with 16px under it. Labels: "Tool error" in `blocked`; tool calls ("Tool · Bash") in `working`; "Assistant" and Markdown file names in `accent`; the rest `muted`. Messages and Markdown files render as Markdown at 13px; tool output as a 12px code block. A source file with a known extension shows in a read-only code editor: 12px, no line numbers, soft wrap, 18px per line plus 24px, 64 to 320px tall, colored from the theme (keywords `ansi5`, strings `ansi2`, comments `dim`, functions `ansi4`, types and operators `ansi6`, numbers, constants and booleans `ansi3`, variables `foreground`, punctuation `muted`). Text can be selected. Before any output: "Loading helper output…", "No output yet" or the error, 13px `muted`, 8px padding.
- Footer: 44px tall, 12px side padding, 8px gaps, a 1px `border` line above it. "Open parent session" on the left. On the right: "Jump to latest" (or "New output · Jump to latest"), "Latest output" in 11px `dim` when only the tail is shown, and "Refresh". Buttons: 28px tall, 8px side padding, 5px corners, 12px `muted`; `hover` background and `foreground` text on hover.

**Notice.** Fills Herdr's notice area on `popover`, 18px side padding, 12px gaps, `hover` on hover. Left: the notice's icon at 18 × 18px, else an 8px dot: `blocked` for errors, `working` for warnings, `done` for success, else `accent`. Then the title in 13px semibold `foreground` and the body in 12px `muted`, each cut to its first line (with `fitHeight` they wrap, at least 70px tall with 12px top and bottom padding). The tooltip is title · body. For an agent that finished or needs you, the title is the task and the body is Herdr's title and the space: "Build agent tree" over "Codex finished · herdr configuration". A machine-login notice reads "<machine> needs a login: run" over the command `hc machine login <machine>` and a "Copy" button (12px `foreground` on `raised`, 6px by 3px padding, 4px corners).

## How it behaves

- **Status marks.** Working: a 12px ring spinner in `working`, one turn every 900ms. Needs you: a 6px `blocked` dot. Done: a 6px `done` dot. Idle: a 6px ring with a 1.3px `idle` border. No status: a 6px `dim` dot. Tooltips: "Working", "Needs you", "Done", "Idle", "Status not reported". A helper record in `error` counts as needs you.
- **Where status comes from.** Herdr only: the agent's status, or Herdr's live record for a helper inside a terminal. The session files add titles, models, effort and who started whom, never status. Codex sub-agents are the exception: they are listed, as working, only while their log says a task is running.
- **Urgency.** A row counts as its most urgent self or helper: needs you, done, working, idle. An agent whose helper needs you sits under "Needs you".
- **Order.** Pinned first. By priority, then most urgent first; by space, Herdr's own agent order, with groups in order of first appearance. The top-level order goes to `agent.next`, `agent.prev` and `agent.select`.
- **The tree.** Terminals an agent started with `hc run` nest under it, to any depth. One that is itself an agent shows only there; pinned, it also shows at the top level. Claude Code sub-agents and background shells nest under their terminal, and a sub-agent's own sub-agents under it. Helpers that end leave the tree.
- **Clicks.** A top-level row, or a nested terminal that is an agent, runs `pane.focus`. A nested terminal that is not an agent runs `terminal.peek`. A helper inside a terminal opens its helper window, one per helper; opening it again replaces it where it was dropped.
- **Folding.** A chevron folds a family. A family with a helper that needs you stays open. A group heading folds its group, except "Needs you", which only gains the chevron. "Collapse all" folds every family shown, "Expand all" opens them, and both open every group. Folds and Active only are kept across restarts.
- **Active only** hides top-level rows whose urgency is idle or none.
- **Sort button** switches between priority and grouped by space. It is the same setting Herdr's own Agents list uses.
- **Updates.** The session files are read at start, then every 5 seconds while the Herdr window is visible, one read at a time. A terminal whose program changed during a read gets no result. A failed read clears models and effort and shows Retry; the tree keeps updating.
- **Helper window.** It reads every 3 seconds while Herdr is visible, opens at the latest output and follows it. A scroll or a press in the output pauses following: new output is held, and the button reads "New output · Jump to latest". "Jump to latest" shows it and follows again; "Refresh" does that and reads now. "Open parent session" runs `pane.focus` on the parent (`terminal.peek` if it is not an agent) and closes the window. ✕ closes it. A press outside the output drags the window.
- **What the window shows.** A Claude Code sub-agent: its own transcript. "Task" is text sent to it, "Assistant" its replies, "Tool · Name" each tool call with only its description or file path, "Tool output" and "Tool error" the results. A file read shows under the file's name, without line numbers. Thinking is left out, and so are `<system-reminder>`, `<environment_context>` and `<developer_instructions>` blocks. A background shell: its output file, as one "Shell output" block. A Codex sub-agent: its messages, tool calls by name and tool output.
- **Notices.** A click runs the notice's action (such as focusing the agent) and closes it. "Copy" copies the login command and reads "Copied". Only notices that focus an agent or pane, are not errors, and have a title ending in "finished", "needs you", "needs input" or "blocked" change. The task is the pane name, else a tab name the person set, else the agent's title, skipping numbers, paths, the address and the program's name. It is fixed when the notice appears. The space is the agent's space, else the body without a trailing " / 1". With no task, the title stays and the body becomes the space.

## Built from

- Two folders. `mods/agent-tree/`: `mod.json`, `main.js`, `tree.js`, `follow.js`, `details-view.js`, `discover.py`, `details.py`. `mods/agent-tree-toast/`: `mod.json`, `main.js`, `content.js`. No layout, no `keys.json`, no art of their own.
- They are modified copies of Herdr's shipped `agents` and `toast` mods (Herdr 0.1.20, Apache-2.0).
- `mods/agent-tree/mod.json`: `{ "place": "none", "title": "Agents", "cloned_from": { "name": "agents", "version": "0.1.20" } }`. `mods/agent-tree-toast/mod.json`: `{ "place": "none", "cloned_from": { "name": "toast", "version": "0.1.20" } }`.
- **Use.** In a clone of the shipped layout, set the Agents block's content to `{ "mod": "agent-tree" }`. For the notices, set the layout root property `"toast": "agent-tree-toast"`. `install.sh` copies the runtime files to `${HERDR_APP_HOME:-~/.config/herdr-app}/mods/`, marks each folder with `.agents-view-installed`, and runs `herdr-app check` on both.
- `main.js` imports `View`, `div`, `image`, `svg` from `gpui-kit`; `h_flex`, `v_flex` from `gpui-base`; and from `herdr`: `agents`, `terminals`, `focused`, `run`, `theme`, `shared`, `setShared`, `setAgentOrder`, `layout`, `window`, `checking`, `exec`, `appHome`, `props`, `openOverlay`.
- `tree.js` is pure: `assemble(agents(), terminals(), found)` builds the tree from live terminals (their `parent` and `records`), plus `urgency`, `countNodes`, `modelLabel`, `metadataLabel`.
- **Read.** Live terminals with no `/` in the address, as `{address, argv, cwd, foreground, records}`, go as JSON to `exec("python3", [appHome() + "/mods/agent-tree/discover.py", json], { timeout: 12000 })`. It prints `{ "<address>": { model, effort, children: [{id, title, status, kind, model, effort, parentId, source}] } }`.
- **Rail:** the layout node with id `sidebar` has `size.px` under 160. **Sort:** `shared("agents.sort")`, set to `"grouped"` or `"priority"` with `setShared`. Folds are in `localStorage` `folds` (`group:<key>` for groups), the filter in `activeOnly`.
- **Helper window.** The same mod: `openOverlay({ mod: "agent-tree", kind: "window", key: "helper-<address>:<id>", width: 760, height: 580, props: { helper: true, address, recordId, source, title, model, effort, status } })`. With `props().helper`, `init` hands off to `HelperDetails` in `details-view.js`. It runs `exec("python3", [appHome() + "/mods/agent-tree/details.py", terminalJson, recordId, source], { timeout: 10000 })` and draws with `TextView.markdown`, `Editor`/`EditorState` and a `ScrollHandle`, all from `gpui-base`, plus `terminals`, `agents`, `theme`, `window`, `exec`, `appHome`, `checking`, `run`, `closeOverlay` from `herdr`. `follow.js` holds the pause, hold and resume logic.
- **`discover.py`** (standard library, reads only):
  - Claude Code, when an argv part is named `claude`. Profiles: `~/.claude`, every `~/.claude-*`, and a `CLAUDE_CONFIG_DIR=` argv part. The session is `sessions/<foreground pid>.json` (matching `pid`, a UUID `sessionId`), else a `--resume <uuid>` argument. The transcript is `projects/<cwd with non-alphanumerics as ->/<id>.jsonl`, else `projects/*/<id>.jsonl`. From its last 1 MiB (and its first 1 MiB when no model turned up): the newest `assistant` `message.model` (not `<synthetic>`) and `perTurnEffort` or `effort`. These override `--model`, `-m` and `--effort` from argv.
  - Each record id matching `[A-Za-z0-9_-]{1,128}` with state working, blocked, error, idle or done. Ids starting with `b` are shells. Others read `<session>/subagents/agent-<id>.meta.json` (`description`, `model`, `effort`, `parentAgentId`) and `agent-<id>.jsonl` the same way.
  - Codex, when an argv part is named `codex` and has `resume <uuid>`: `~/.codex/state_5.sqlite`, read-only. `threads` gives `model`, `reasoning_effort`, `rollout_path`; `thread_spawn_edges` with status `open`, followed down, gives sub-agents. One is kept when its rollout is under `~/.codex` and the last of `task_started`, `task_complete`, `turn_aborted` in its last 256 KiB is `task_started`. `turn_context` rows give model and effort.
- **`details.py`** imports `discover.py` and prints `{text, kind, truncated, error?, blocks?: [{label, text, kind, language?}]}`. It reads the last 512 KiB of `<session>/subagents/agent-<id>.jsonl`; for a shell, of `<temp>/claude-<uid>/<project>/<session>/tasks/<id>.output` (temp: Python's temp folder, `/tmp`, `/private/tmp`); for Codex, a rollout under `~/.codex/sessions` that descends from the parent thread. It keeps the last 48,000 characters. A file read uses `toolUseResult.file.content` when present; the extension picks the editor language.
- **Toast.** `main.js` imports `props`, `closeOverlay`, `run`, `theme`, `agents`, `panes`, `spaces`. `init` calls `notificationContent(props(), agents(), panes(), spaces())` from `content.js` once; `render` lays that over `props()`.
- Icons from the shipped `workspace-chrome` mod: `spinner.svg` (with `.spin(900)`), `chevron-down.svg`, `chevron-right.svg`, `layers.svg`, `terminal.svg`, `clock.svg`, `check.svg`, `x.svg`.
- Theme tokens: `chrome`, `surface`, `popover`, `raised`, `border`, `hover`, `selected`, `foreground`, `muted`, `dim`, `accent`, `working`, `blocked`, `done`, `idle`, `ansi2` to `ansi6`.

## Watch out

- **It runs programs and reads outside its folder.** `python3` every 5 seconds, and every 3 seconds per open helper window. It reads `~/.claude`, `~/.claude-*`, `~/.codex` and Claude Code's task output in the temp folder. It writes only its own `localStorage`, makes no network requests and sends nothing to agents.
- **Keep the folder name `agent-tree`.** The helpers are found at `appHome() + '/mods/agent-tree/discover.py'` and `.../details.py`, and the window opens `mod: 'agent-tree'`. `details.py` imports `discover.py`, so they stay side by side. `install.sh` copies real files because Herdr does not reliably reload changes through a symlink.
- **Claude Code and Codex formats are internal.** Session records, transcripts, sub-agent meta files, the task output path, the `b` prefix for shells, Codex's `state_5.sqlite` tables and rollout events can all change. Models, effort and helper output then go missing, mostly without an error.
- **Found by argv name.** The JS does not pass `status`, so `discover.py`'s `status.app` check never fires. A Claude Code or Codex started under another name (a wrapper, `node cli.js`) gets no metadata. Codex needs `codex resume <uuid>` in its argv. `CLAUDE_CONFIG_DIR` counts only as an argv part (`env CLAUDE_CONFIG_DIR=… claude`), not from the environment.
- **This computer only.** Remote terminals keep their tree but get no models, and their helper windows say "This helper is no longer available on this machine."
- Codex sub-agents always show as working; Codex's waiting and permission states are not shown.
- The window's status word uses the record's raw state. `error` has no theme token, so it reads "Status not reported" in `dim`. A Codex window keeps the status it opened with.
- Only top-level agents go to `setAgentOrder`; nested agents fall to the end of `agent.next`. Rail numbers count the rows shown, so with Active only on they can differ from `agent.select {index}`.
- Without a layout node with id `sidebar`, it never switches to the rail.
- Old model ids read oddly: `claude-3-5-sonnet-20241022` → "3 5-Sonnet".
- The window's buttons stop the click, not the mouse-down. The output area stops mouse-down, so selecting text does not drag the window.
- Guard every timer with `checking()` so `herdr-app check` runs no Python. `close()` releases the `ScrollHandle` and each `EditorState`.
- Limits: session and meta JSON over 256 KiB are skipped; transcripts are read 1 MiB from the end; window output 512 KiB, then 48,000 characters; tool detail 220 characters; titles 512; indent depth 8; SQLite waits 0.1 s; helper timeouts 12 s and 10 s.
- The notice rewrite matches English title endings ("finished", "needs you", "needs input", "blocked").
- `install.sh` refuses a link or an unknown mod at either name and then copies nothing. The README asks for Python 3.10+; the helpers use `Path.is_relative_to` (3.9+).
- Herdr generates `gpui-kit.d.ts` and `jsconfig.json` in each folder; they are git-ignored.

## Done when

- `./install.sh` ends with `herdr-app check` passing for both mods, and the check starts no `python3`. `npm test` passes.
- With the Agents block set to `{ "mod": "agent-tree" }`, the sidebar shows "Agents", "N · M helpers", the sort button, "Active only" and "Collapse all", with agents grouped under "Needs you", "Done", "Working" or "Idle".
- A Claude Code agent shows its model and effort under its title, such as "Opus 4.6 · high".
- Start a sub-agent in it: within about 5 seconds a nested row appears with an elbow, a spinner, the sub-agent's description and its model, and the parent shows a count badge. A background shell adds a row with a terminal icon and "Shell".
- Clicking the sub-agent opens a 760 × 580 window titled with its description, showing "Task", "Assistant" and "Tool · …" blocks and following new output. Scrolling up pauses it; new output then turns the button into "New output · Jump to latest".
- Clicking the shell row shows its output under "Shell output".
- An agent started with `hc run` from another nests under it; clicking it focuses its pane, or peeks if it is not an agent.
- A folded family stays folded after a restart. A family whose helper needs you does not fold.
- "Active only" hides idle agents and shows "No active agents" when none are left. The sort button switches to space headings and back.
- Narrowed under 160px, the sidebar shows numbered rows with status marks.
- `codex resume <uuid>` with a working sub-agent shows it nested with model and effort; it leaves when its task completes.
- With `"toast": "agent-tree-toast"`, a finished notice for an agent in a named pane shows the pane name as its title and "… finished · <space>" below. Clicking it focuses the agent. Error notices look unchanged.
- Nothing under `~/.claude` or `~/.codex` changes while it runs.
