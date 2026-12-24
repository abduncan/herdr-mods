# herdr-mods

Mods and a layout for the [Herdr](https://herdr.dev) desktop app. Each folder is one
build: its `RECIPE.md` describes it, and `preview.png` shows it.

| Folder | Kind | What it does |
|---|---|---|
| [`agent-search/`](agent-search/) | mod | ⌘K search across spaces by name, agents by name, and what was said in every open Claude Code agent. Enter opens the space or agent. |
| [`agent-runs/`](agent-runs/) | mod | A floating window that lists one Claude Code agent's sub-agents and workflows, with the model each runs on. |
| [`agent-sidebar/`](agent-sidebar/) | layout | Herdr's `main` layout with a sidebar that adds: spaces that expand to list their sessions (drag a session onto another space to move it there), status filter chips on Agents, a search box that opens agent-search, and a sub-agents button on Claude rows. Ships agent-search and agent-runs. |
| [`claude-chrome/`](claude-chrome/) | config | Claude Code in the "Start an agent" menu starts as `claude --chrome`, so its agents have the Claude in Chrome browser tools. |
| [`reopen-tab/`](reopen-tab/) | mod | ⌘⇧T reopens the last closed tab in its space, with its name, position and panes in their folders. Claude Code panes resume their conversation. |
| [`agents-view/`](agents-view/) | mods | An Agents sidebar that nests each agent's helpers as a tree (terminals it started, Claude Code sub-agents and background shells, Codex sub-agents) with model and effort, plus a window to read a helper's output. Also a notice mod that leads with the task name. |

![Agent sidebar](agent-sidebar/preview.png)

## Install

Ask the agent in your Herdr window to add one, for example:
"Add the Herdr mod at https://github.com/abduncan/herdr-mods/tree/main/agent-search".
Herdr's own guide tells it how.

By hand:

1. Copy `<folder>/mods/*` into `~/.config/herdr-app/mods/`, and for the layout,
   `agent-sidebar/layouts/agent-sidebar.json` into `~/.config/herdr-app/layouts/`.
2. Add the keys in `<folder>/keys.json` to `~/.config/herdr-app/keys.json` (⌘K opens agent-search; Ctrl+Shift+K on Linux and Windows).
3. Run `herdr-app check ~/.config/herdr-app/mods/<name>` for each mod.
4. For the layout: `herdr-app do layout.switch '{"name":"agent-sidebar"}'`. `ctrl-shift-l` switches back.
5. For reopen-tab: add a block showing it to your layout (see its RECIPE; it draws nothing,
   so an 8px margin row works). ⌘⇧T only reaches a copy that is shown.
6. For agents-view: run `agents-view/install.sh`, then follow `agents-view/README.md`.
7. For claude-chrome: add the `"claude"` entry in `claude-chrome/programs.json` to
   `~/.config/herdr-app/programs.json` (copy the file if you have none). Herdr reads it live.

## What they touch

- agent-search and agent-runs run `python3` and `hc` on the agent's machine and read
  `~/.claude` (Claude Code's session records).
- agent-search keeps a text index of conversations in `~/.cache/herdr-agent-search`.
  The first search takes about 2 seconds while it builds; later ones take about 50 ms.
- agents-view runs `python3` every 5 seconds and reads `~/.claude`, `~/.claude-*` and
  `~/.codex` (read-only).
- reopen-tab runs `hc get` and reads `~/.claude/sessions/` to find each Claude Code
  session, and keeps the last 20 closed tabs in its own storage.
- The sidebar moves a dragged session with `terminal.park`, then `hc label` (its
  `herdr.space` and `herdr.tab` labels) on the session's own machine.
- Nothing uses the network.
- Claude Code's record formats are internal, so a Claude Code update can break both.

## License

Apache-2.0. `agent-sidebar` and `agents-view` are modified copies of mods and the `main`
layout that ship with Herdr (Apache-2.0); see [NOTICE](NOTICE).
