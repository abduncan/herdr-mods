# herdr-mods

Mods and a layout for the [Herdr](https://herdr.dev) desktop app. Each folder is one
build: its `RECIPE.md` describes it, and `preview.png` shows it.

| Folder | Kind | What it does |
|---|---|---|
| [`agent-search/`](agent-search/) | mod | ⌘K search across spaces by name, agents by name, and what was said in every open Claude Code agent. Enter opens the space or agent. |
| [`agent-runs/`](agent-runs/) | mod | A floating window that lists one Claude Code agent's sub-agents and workflows, with the model each runs on. |
| [`agent-sidebar/`](agent-sidebar/) | layout | Herdr's `main` layout with a sidebar that adds: spaces that expand to list their sessions, status filter chips on Agents, a search box that opens agent-search, and a sub-agents button on Claude rows. Ships agent-search and agent-runs. |
| [`claude-chrome/`](claude-chrome/) | config | Claude Code in the "Start an agent" menu starts as `claude --chrome`, so its agents have the Claude in Chrome browser tools. |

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
5. For claude-chrome: add the `"claude"` entry in `claude-chrome/programs.json` to
   `~/.config/herdr-app/programs.json` (copy the file if you have none). Herdr reads it live.

## What they touch

- agent-search and agent-runs run `python3` and `hc` on the agent's machine and read
  `~/.claude` (Claude Code's session records).
- agent-search keeps a text index of conversations in `~/.cache/herdr-agent-search`.
  The first search takes about 2 seconds while it builds; later ones take about 50 ms.
- Nothing uses the network.
- Claude Code's record formats are internal, so a Claude Code update can break both.

## License

Apache-2.0. `agent-sidebar` is a modified copy of the sidebar and `main` layout that ship
with Herdr (Apache-2.0); see [NOTICE](NOTICE).
