# Agents view for Herdr

A native Agents sidebar with expandable helper trees, model names and reasoning effort. Uses your Herdr theme and a 45 px row height.

- Groups sessions by priority or space.
- Shows Herdr child terminals, Claude internal agents and background shells, and identifiable Codex subagents.
- Opens internal helper transcripts or shell output in a live, read-only window. Terminal helpers use Herdr's terminal peek.
- Remembers folds and the active-only filter. Helpers needing input stay visible.
- Omits model and effort when the source cannot verify them.

## Install

Requires Herdr desktop (tested with 0.1.20), Python 3.10+, and local Claude Code or Codex session data. Node is only needed for development tests.

1. Clone or download this folder anywhere on your computer.
2. Install the runtime files:

   ```sh
   cd /absolute/path/to/agents-view
   ./install.sh
   ```

   The script copies the runtime files into `${HERDR_APP_HOME:-$HOME/.config/herdr-app}/mods/agent-tree`, installs the companion `agent-tree-toast`, and checks both mods. The installer refuses symlinks and unrecognized existing mods before copying anything. It updates copies marked as belonging to this package; an older unmarked copy is adopted only when all runtime files match exactly. Back up and move aside any conflicting mod first. Run the same command after source edits. A real installed folder is used because Herdr does not reliably reload changes through a symlink.

3. Clone your shipped layout before editing it. In your personal layout, replace only the Agents block's content:

   ```json
   { "mod": "agent-tree" }
   ```

To use task-aware completion notices, also set the personal layout's root property:

```json
"toast": "agent-tree-toast"
```

Completion notices show the task name first, with the event and space below. Automatic numeric tab names are omitted. Existing click actions, application errors and machine-login notices keep their behavior.

Herdr applies the change live. To uninstall, restore the block's original mod reference and its previous root `toast` property. Your agents keep running.

## Controls

Click a chevron to fold a family. Click **Collapse all** or **Expand all** for the full tree. **Active only** hides idle sessions; the header icon switches priority/space grouping. Group headings also fold.

Click a session to focus it. Click a Herdr terminal helper to focus its pane or open its terminal peek. Click an internal helper to inspect its own output; **Open parent session** returns to the controlling agent. Internal helper views are read-only because those helpers share their parent's terminal. Messages and Markdown file reads render as Markdown, with tool activity and output in separate sections. File-read line gutters are removed from Markdown. Source-file reads use Herdr's read-only code editor with theme-based syntax colors; assistant/file labels, tool activity, and errors use the theme's accent, working, and blocked colors. Views open at the latest output. Manual scrolling or selecting text pauses following and freezes the visible transcript; fresh output is buffered so history cannot shift underneath you. **Jump to latest** applies buffered output and resumes following.

## Data and limits

Status comes from Herdr's live OSC records. Claude metadata comes from the foreground process's PID session file, its profile's session transcript, and exact helper metadata. Background shell output comes from the corresponding Claude task output file. The reader supports the default `.claude` profile and `.claude-*` profiles.

Codex discovery requires an explicit resume UUID in the terminal command. It reads the local `state_5.sqlite` database in read-only mode, follows spawn relationships, and checks bounded rollout events for currently working helpers. Older or changed schemas degrade to missing metadata. Codex permission/wait states are not inferred from prose.

Remote terminals retain the native terminal tree; local files are never matched against remote PIDs. Internal remote helper output is unavailable. Session files missing or outside the recognized locations show no metadata or a clear unavailable-output state. Native helpers disappearing from the core disappear from the sidebar; an already-open detail window can retain their output.

The metadata refresh runs every five seconds while Herdr is visible. Open output windows refresh every three seconds. Transcript reads are bounded; long output windows show the latest portion. No credential stores are read, no network requests are made, and no processes are started or stopped except the short-lived Python readers. The mod does not send messages to agents.

## Develop

```sh
npm test
herdr-app check "${HERDR_APP_HOME:-$HOME/.config/herdr-app}/mods/agent-tree"
```

Runtime files: `mods/agent-tree/` (`main.js`, `tree.js`, `details-view.js`, `follow.js`, `discover.py`, `details.py`, `mod.json`) and `mods/agent-tree-toast/` (`main.js`, `content.js`, `mod.json`). Tests are in `tests/`. There are no runtime package dependencies. Herdr generates editor declarations locally; they are excluded from version control.

Based on Herdr's shipped `agents` and `toast` mods (cloned from 0.1.20, Apache-2.0). Licensed under Apache-2.0; see the repository's `LICENSE` and `NOTICE`.
