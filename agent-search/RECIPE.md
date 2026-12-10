# Agent search

A search box that drops from the top of the window when you press ⌘K. Type a few words. It lists the spaces and agents whose names match, then every open agent where those words were said: your messages, Claude's replies, task notifications and `!` shell lines from each Claude Code session, and the screen of any other agent. Each hit shows who said it and how long ago, with the word highlighted. Arrow to a line and press Enter to go to that space or agent.

![Agent search](preview.png)

## What you see

A popup centered at the top of the window, 40px below the top edge, 720px wide and 70% of the window's height. Background `popover`, text 13px. Three bands, top to bottom:

- **Search bar.** 48px tall, 16px side padding, 10px gaps, a 1px `border` line under it. A 16px search icon in `dim`. The input at 14px in `foreground`, placeholder "Search spaces, agents and what was said…". While a search runs and the box isn't empty, a 13px spinner in `dim`. At the right, an "Esc" chip: 11px `dim`, 6px by 2px padding, 5px corners; on hover, `hover` background and `foreground` text.
- **Results.** The rest of the height. Scrolls. 6px bottom padding.
- **Footer.** 30px tall, 16px side padding, 14px gaps, a 1px `border` line above it, 11px `dim`. "↑↓ move" and "↵ open" on the left. On the right, "Reading conversations…" until the first pass over the transcripts ends, then "Searches your messages and Claude's replies".

The results come in sections. Each section starts with a 28px header: 12px side padding, 6px top padding, 11px medium `dim`. Its name is on the left and a note in normal weight on the right.

With the box empty there is one section, **All agents**, with the agent count as its note. It holds up to 50 agent rows.

With words in the box:

1. **Spaces**, only when some match. Note: the count. Up to 6 space rows, then "N more spaces match" (24px tall, 39px left padding, 11.5px `dim`).
2. **Agents**, only when some match. Note: the count. Up to 8 agent rows, then "N more agents match".
3. **Conversations**, always. Note: "Indexing…" until the first pass ends; "Searching…" while the rows shown are for an older query; else "12 messages in 3 agents" ("1 message", "1 agent"), or nothing when none match. Under it, each matching agent gets a source row and up to 3 hit rows. The agent with the newest hit comes first; agents matched only on screen come last. With no match: `Nothing said in an open agent matches "<query>".` in 12px `dim` with 12px by 8px padding. An error shows in the same place in `blocked`.

Last, always: a **Run a command…** row.

The rows share a 4px side margin, 8px side padding, 9px gaps and 7px corners. The selected row has a `selected` background; hover shows `hover`.

- **Agent row**, 32px. A 14px status slot, the agent's title in `foreground` (truncated), then where it is in 11.5px `dim`: "space · tab · machine". A tab named only by its number reads "tab 2". There is no machine for this computer. A blocked agent adds "needs you" in 11px `blocked` at the right.
- **Space row**, 32px. The space's mark, its name without a leading emoji, then in 11.5px `dim`: "3 agents" ("1 agent", "no agents") · its branch, unless it is `main` or `master` · its machine. The shown space adds "shown" in 11px `dim`. A blocked space adds "needs you" in 11px `blocked`.
- **Source row**, 30px, 4px top margin. The agent's status slot, its title in medium weight, where it is, the program's 14px icon (tinted `muted` when the icon is a one-color glyph), and the match count in 11px `dim` when it is above 3.
- **Hit row**, 28px, 31px left padding so it sits under the source row's title, 12px text. A 42px column says who, in 11px: "You" in `accent`; "Claude", "Task", "Shell" or "Screen" in `dim`. Then the snippet in `muted`: up to 36 characters before the match ("…" in front when cut), the first search word highlighted (`accent` at 25% alpha behind `foreground` text, 3px corners, 1px side padding), then the rest, truncated. At the right, how long ago in 11px `dim`: "now", "5m", "3h", "2d". Screen hits have no time.
- **Run a command…**, 32px, 6px top margin, `muted` text. A 13px terminal icon, the label, and at the right the command palette's key from keys.json in 11px `dim` (for example "⌘⇧P").

A space's mark is the sidebar's. With the layout option `space_marks` set to `letter`: a 16px square with 4px corners in the space's color, holding its leading emoji or its first letter in 9.5px bold white. Otherwise: its leading emoji at 13px, else a 9px square with 3px corners in its color.

An agent's title follows the sidebar's Agents list. It is the terminal title without leading status marks (`[ ! ] `, `[ . ] `, `✋`, `⏳`, stray symbols). If that is empty or just the address, it falls back to the pane's name, then the program's name, then the address.

## How it behaves

- ⌘K opens it (Ctrl+Shift+K on Linux and Windows). It is also in the command palette as "Search agents and what was said" (also found by "find", "transcript", "conversation", "chat", "claude"). Running `mod.open` for it again closes it.
- The box has the keyboard as soon as the popup opens.
- Agent status, in a 14px slot: **working** is a 12px ring spinner in `working`, one turn every 900ms. **Blocked** is a 7px dot in `blocked`, plus "needs you" on agent rows. **Done** is a 7px dot in `done`. **Idle** is a 7px ring with a 1.5px border in `idle`.
- Agents are sorted most urgent first (blocked, done, working, idle), then the most recently changed.
- Spaces and agents filter as you type. The query is split on spaces. Every word must appear, in any case, anywhere in the row's text. Spaces match on name, folder, branch and machine. Agents match on title, space, tab, pane name, program name and address.
- What was said is searched 160ms after you stop typing. One search runs at a time. Typing during one runs the newest query when it ends. The search-bar spinner turns meanwhile.
- ↑ and ↓ move the selection over space, agent, hit and Run-a-command rows. They wrap at the ends and scroll the row into view. Source rows are skipped. Hovering a row selects it. Typing puts the selection back on the first row.
- Enter or a click closes the popup, then: a space runs `space.select`, the same as a click in the sidebar. An agent, source or hit row runs `pane.focus` on that agent's pane. Run a command… opens the command palette.
- Esc, the Esc chip or a click outside closes it.
- Opening it finds each Claude Code agent's session and brings the index up to date before you type. The first search takes about 2 s while it indexes ("Indexing…"). Later ones take about 50 ms.
- For a Claude Code agent it searches your messages, Claude's text replies, task notifications ("Task"), and `!` shell input and output ("Shell"). It leaves out tool calls, tool output, sub-agent turns, compaction summaries, slash-command echoes, "[Request interrupted…" lines and the "This session is being continued…" preamble. `<system-reminder>` blocks are removed first. Newest first. The count is every matching message; three are shown.
- For any other agent it searches the last 2000 lines of its screen and history, newest line first. The count is matching lines; three are shown. This runs only when the box has words in it.
- It searches agents open now. An agent started while the popup is open is searched by its screen.

## Built from

Files:

- `mods/agent-search/mod.json`: `"place": "none"` (never docked), `"title": "Search agents"`, `"overlay": { "kind": "popup", "at": "top", "offset": 40, "width": 720, "height": 0.7 }`, and one palette entry: `{ "title": "Search agents and what was said", "command": "mod.open", "args": { "name": "agent-search" }, "words": "find transcript conversation chat claude" }`.
- `mods/agent-search/main.js`: the view.
- `mods/agent-search/search-helper.js`: the transcript search, a Python script kept as `` export const SEARCH_PY = String.raw`…` ``, run on each agent's machine.
- `keys.json`: `{ "global": { "cmd-k": "mod.open:agent-search", "ctrl-shift-k": "mod.open:agent-search" } }`.

main.js imports `View`, `div`, `image`, `svg` from `gpui-kit`; `v_flex`, `h_flex`, `InputState`, `Input`, `ScrollHandle` from `gpui-base`; `agents`, `checking`, `closeOverlay`, `exec`, `hc`, `keys`, `layoutOptions`, `props`, `run`, `shared`, `spaces`, `theme`, `window` from `herdr`; and `SEARCH_PY` from `./search-helper.js`.

- **Input.** `InputState.new({ placeholder })`. On `change`: reset the selection, then `cx.timer.after(160, …)` with a counter so only the last keystroke searches. On `submit`: open the selected row. `this.input.focus()` in `init`, and again after 600ms.
- **Preset.** If `props().query` is a string, it fills the box. Another mod can open it with `openOverlay({ mod: "agent-search", props: { query } })`.
- **On open**, skipped when `checking()`: take the helper's source from `import { SEARCH_PY } from "./search-helper.js"`. For each agent with `program.key === "claude"` (or `app === "claude"`), run `hc(["get", address, "--json"])` and keep `foreground.pid`. Then run one search with the current query. An empty query brings the index up to date and returns no hits.
- **Search.** Group the Claude agents that have a pid by machine: the part of `address` before `/`, or null for this computer. Per machine, in parallel: `exec("python3", ["-I", "-c", source, query, "pid,pid,…"], { on: machine, timeout: 120000 })`. Its stdout is `{"agents": {"<pid>": {"count": n, "hits": [{ts, role, before, match, after}]}}, "ms": n}`. For every agent without a pid: `hc(["read", address, "--lines", "2000"])`, searched in JavaScript the same way (36 characters before, 260 after). All run under `Promise.allSettled`. An error shows only when nothing at all was found.
- **Open a row.** `closeOverlay(props().overlay)`, then `run("space.select", { id })`, `run("pane.focus", { pane: agent.pane })` or `run("app.palette")`.
- **Keys.** `on_key_down` on the root `v_flex`: `escape` closes; `down` and `up` move and call `cx.stop_propagation()`. A `ScrollHandle` with `track_scroll` on the list and `scroll_to_item(row index)`.
- **Space colors.** `shared("space.colors")[space.id]`: a theme name (`ansi1` to `ansi6`) or `#rrggbb`, default `ansi6`. Color marks use the theme color. Letter marks use stronger fixed colors: ansi6 `#1b8a7e`, ansi3 `#c8653a`, ansi4 `#3f74d9`, ansi5 `#7461e0`, ansi2 `#2f8f55`, ansi1 `#c24f84`. `layoutOptions().space_marks` picks the style. The leading emoji is found with the sidebar's emoji regex.
- **Palette key hint.** The `keys()` entry with `section: "global"` and `action: "app.palette"`. `cmd`, `shift`, `alt`, `ctrl` become ⌘ ⇧ ⌥ ⌃; the key is upper-cased.
- **Art.** The shipped `mods/workspace-chrome/search.svg`, `spinner.svg` (with `.spin(900)`) and `terminal.svg`. Program icons from `agent.program.icon`: `svg(...)` when `tint`, else `image(...)`.

The helper uses only the Python standard library (`fcntl`, `glob`, `json`, `os`, `re`, `sys`, `time`). Arguments: `<query> <pid,pid,…>`.

1. Read `~/.claude/sessions/<pid>.json` and take `sessionId`. Skip the pid unless the record is an object and `sessionId` matches `[A-Za-z0-9_-]{1,128}`. Each pid's work runs in its own `try`, so one broken session or cache file drops only that agent, and cache lines that aren't `[ts, role, text]` are ignored.
2. The transcript is the first match of `~/.claude/projects/*/<sessionId>.jsonl`.
3. The index lives in `~/.cache/herdr-agent-search/v3/`: `<sessionId>.jsonl` holds one `[timestamp, role, text]` per message, and `<sessionId>.pos` holds the byte offset read so far. Each run reads only the complete new lines past the offset. If the transcript is now shorter than the offset, or the index file is missing, it starts over.
4. Lines without `"type":"user"` or `"type":"assistant"` are skipped unparsed, and so are lines with `"tool_result"` but no `"type":"text"`.
5. Keep `user` and `assistant` records that are not `isMeta`, `isSidechain` or `isCompactSummary`. The text is the string content, or the `text` parts joined by newlines. Remove `<system-reminder>…</system-reminder>`. Drop messages that start with `<command-name>`, `<local-command-`, `<command-message>`, `[Request interrupted` or "This session is being continued from a previous conversation". A user message that starts with `<task-notification` gets role `task`; one that starts with `<bash-input`, `<bash-stdout` or `<bash-stderr` gets role `shell`. Those two have their tags replaced by spaces.
6. Search newest first. Every word must be a lower-case substring. Keep 3 hits per agent. The snippet is cut around the first word: 36 characters before, 220 after, whitespace collapsed.
7. Hold an exclusive `flock` on `~/.cache/herdr-agent-search/v3/.lock` for the whole run, so two windows never append at once.

## Watch out

- It runs programs: `python3` through `exec`, on each agent's machine, and `hc` (`get` and `read`). Tell the person before adding it.
- It reads files outside its own folder: `~/.claude/sessions/` and full Claude Code transcripts in `~/.claude/projects/`. It writes only `~/.cache/herdr-agent-search/`, a plain-text copy of the messages of every session it has searched. It uses no network.
- Claude Code's session files and transcript format are internal and may change. If they do, Conversations stops matching or shows the helper's error. Spaces, agents and screens keep working.
- The skip in step 4 matches raw bytes, so it assumes compact JSON (`"type":"user"`, no space after the colon). Keep it that way, or drop the skip.
- The first search after opening takes about 2 s while it indexes. Later ones take about 50 ms. On first index, a large transcript is read into memory whole.
- The index is never pruned: one `.jsonl` and one `.pos` per session ever searched. Deleting `~/.cache/herdr-agent-search` resets it. Changing `v3` in the path forces a full rebuild.
- `herdr-app check` passes but prints a warning about a stranded `cx.timer.after`. It comes from the 600ms refocus, set before the `checking()` guard. It is harmless.
- The Python lives in a JS module imported relatively, so the mod keeps working if its folder is renamed. The module is a `String.raw` template: the Python must contain no backtick and no `${`. Renamed, the palette entry in `mod.json`, the `keys.json` actions and the sidebar's `mod.open` call still name `agent-search`: change those.
- The helper is sent from this computer as `python3 -I -c <source>`. Other machines need `python3`, not the mod. `-I` keeps the person's Python environment and current folder out of it.
- `fcntl` makes the helper Unix-only: macOS and Linux.
- The pid is `foreground.pid` from `hc get <address> --json`. It must be Claude Code's own process. If Claude Code was started through a wrapper that stays in the foreground, that pid has no session file, so the agent gets neither transcript nor screen results.
- Pids are looked up once each time the popup opens.
- The highlight is `theme().accent + "40"`, which assumes `accent` is `#rrggbb`.
- The icons are the shipped `workspace-chrome` mod's. If a Herdr update renames them, they draw blank.
- `"at": "top"` and `"offset": 40` in the overlay are copied from the shipped `picker` mod's `mod.json`. They are not in `herdr.d.ts`.
- `cmd-k` (macOS) and `ctrl-shift-k` (Linux, Windows) are bound in `global`. Plain `ctrl-k` is left alone: shells use it. A `terminal` section that binds either key wins while a terminal has focus. When merging `keys.json`, ask before replacing a key the person already uses.
- Each search runs `hc read` on every agent that isn't Claude Code. There is no cap on how many.
- Limits: 6 spaces, 8 agents and 3 hits per agent with a query; 50 agents with the box empty, with no "more" row past 50; 2000 screen lines; a 120 s helper timeout.

## Done when

- `herdr-app check` on `mods/agent-search` passes. The `cx.timer.after` warning is fine.
- ⌘K (Ctrl+Shift+K on Linux and Windows) opens a 720px popup near the top, with the cursor in the box. Esc closes it.
- With the box empty, "All agents" lists the open agents, blocked ones first, with the same status marks as the sidebar.
- Typing part of a space's name, folder or branch lists it under Spaces. Enter shows that space, as a sidebar click would.
- Typing an agent's name lists it under Agents. Enter focuses its pane.
- Typing a word you said to a Claude Code agent lists that agent under Conversations with a "You" hit, the word highlighted and how long ago. A word from Claude's reply gives a "Claude" hit. A word from a `!` command gives a "Shell" hit.
- A word on the screen of an agent that isn't Claude Code gives a "Screen" hit with no time.
- After the first open, `~/.cache/herdr-agent-search/v3/` holds a `.jsonl` and a `.pos` per open Claude Code session, and the next search answers in well under a second.
- ↑ and ↓ wrap through the rows. Run a command… at the bottom opens the command palette, and the palette lists "Search agents and what was said".
- With Space marks set to Letter, space rows show lettered squares.
