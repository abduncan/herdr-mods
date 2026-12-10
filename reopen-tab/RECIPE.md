# Reopen closed tab

⌘⇧T brings back the tab you just closed, the way a browser does. It comes back in the
same space, with the same name and in the same place, and each terminal pane starts in the
folder it was in. A Claude Code pane comes back in the same conversation
(`claude --resume <session>`). Every other pane comes back as a shell in its folder. Press
⌘⇧T again for the tab closed before that, up to the last 20.

![A Claude Code tab reopened with its conversation](preview.png)

## What you see

Nothing new on screen. The mod draws an empty block.

- ⌘⇧T, or **Reopen closed tab** in the command palette (also found by "undo", "restore",
  "closed"), opens the last closed tab and selects it.
- With nothing to reopen, a notice: "No closed tabs to reopen" (info, 3 seconds).
- If reopening fails, an error notice: "Could not reopen the tab", with the error as its body.

## How it behaves

- **What counts as closed.** Once a second the mod lists every tab on this computer. A tab
  that was there a second ago and is gone now was closed, whether by ⌘W, its close button,
  closing its space or its last program exiting. A tab that still exists never counts, even
  if only a mod pane (such as Files) is left in it. While Herdr's core is loading or
  offline, nothing is recorded.
- **What it remembers** for each tab: its space (id and name), its name (only if someone
  named it), its position, and each terminal pane in order: its folder, whether it runs
  Claude Code, the Claude Code session id and command line. The list keeps the last 20
  closed tabs, newest last, and survives restarts. Tabs closed together (a whole space)
  come back one per ⌘⇧T, first tab first.
- **Reopening.** ⌘⇧T takes the newest entry off the list, then:
  1. Opens a tab with `tab.new` in the same space (if that space is gone, in the space you
     are in), with its name and the first pane's folder and program.
  2. Opens each further pane to the right with `terminal.open` (`place: "right"`), in its
     folder with its program.
  3. Moves the tab back to its old position with `tab.move` if it landed to the right of it.
- **Claude Code panes** come back as `claude <kept flags> --resume <session id>`. Only these
  flags are kept from the old command line: `--chrome`, `--dangerously-skip-permissions`,
  `--verbose`, `--ide`, `--strict-mcp-config`, and `--model`, `--permission-mode`,
  `--add-dir`, `--agent`, `--settings`, `--mcp-config`, `--fallback-model` with their value.
  A prompt, `--resume`, `--continue`, `--session-id`, `--print` and anything else is
  dropped. Without a known session id the pane comes back as a shell.
- **Session ids** are looked up in the background: for each Claude Code pane, when it first
  appears, when its status changes and at least every 5 minutes, one pane at a time.
- **Other programs** (Codex, editors, servers) come back as a plain shell in their folder.
  Re-running their old command could repeat something you didn't mean to.
- Tabs in spaces on other machines are not tracked.

## Built from

- One folder, `mods/reopen-tab/`: `mod.json`, `main.js`, `logic.js`. Plus `keys.json` and a
  layout block.
- `mod.json`:
  ```json
  { "place": "none", "title": "Reopen closed tab",
    "palette": [{ "title": "Reopen closed tab", "command": "reopen-tab.reopen",
      "words": "undo restore closed tab" }] }
  ```
- `keys.json`: `{ "global": { "cmd-shift-t": "reopen-tab.reopen" } }`. ⌘⇧T is free in
  Herdr's default keys on macOS.
- **A layout block.** A mod command reaches only a shown copy, and the copy also does the
  tracking, so the layout you use needs one block showing the mod. It draws nothing, so put
  it in a margin. In Herdr's `main` layout, the 8px `work-bottom` row:
  ```json
  { "id": "work-bottom", "type": "row", "size": { "px": 8 },
    "children": [{ "id": "reopen-tab", "type": "block", "content": { "mod": "reopen-tab" } }] }
  ```
- `main.js`: a `View` from `gpui-kit` (`div`). From `herdr`: `checking`, `exec`, `focused`,
  `hc`, `machines`, `nextCommand`, `notify`, `panes`, `run`, `spaces`. `init` reads the list
  from `localStorage` key `closed` (a JSON array), returns when `checking()`, then starts
  three `cx.spawn` loops:
  1. `await nextCommand()`; on `"reopen"` it reopens.
  2. Session lookup, then `track()`, every 5 seconds.
  3. `track()` every second.
- `track()`: skips unless `machines()` reports this computer's layout `ready`. It snapshots
  `spaces()` (spaces whose `machine` is null) and `panes()` (panes with a `terminal`), finds
  snapshot tabs whose id is no longer in any space, pushes them, saves the list, and keeps
  the new snapshot.
- Session lookup: `hc(["get", address, "--json"])` gives `foreground.pid` and
  `foreground.argv`; `exec("sh", ["-c", 'cat "$HOME/.claude/sessions/$1.json"', "sh", pid])`
  gives `sessionId`. A Claude Code pane is one whose `program.key` is `claude` or whose
  `app` is `claude` or `claude-code`.
- `logic.js` has no imports (Node tests load it): `isClaudePane`, `claudeArgs`,
  `resumeArgv` (session ids must match `[A-Za-z0-9_-]{1,128}`), `snapshotTabs`,
  `closedSince`, `pushClosed` (cap 20), `reopenPlan`.

## Watch out

- **Track in a task, not in `render()`.** A view re-renders only when it is invalidated
  (`cx.notify()`, a reload, a theme change), not when tabs change. A mod that draws nothing
  and watches tabs from `render()` never sees a close.
- **`nextCommand` is an import** from `herdr`, not a global. Without it the command loop
  throws and ⌘⇧T does nothing, with no error shown.
- **Reopening restarts programs.** Closing a tab ends its programs, so their scrollback and
  running state are gone. Only Claude Code gets its conversation back.
- **Split layout is approximate.** Panes come back side by side, left to right, in the order
  Herdr lists them. Herdr doesn't tell mods where each pane sat.
- **Position.** `tab.new` places the tab after the selected one. The mod moves it left to its
  old position but not right, so a tab that lands left of its old place stays there.
- **Claude Code's records are internal.** The session file `~/.claude/sessions/<pid>.json`
  and its `sessionId` field can change in a Claude Code update. Then Claude panes come back
  as shells. A session changed by `/clear` or `/resume` less than a status change ago may
  resume the previous one.
- The first lookup pass with many Claude panes takes a while (about 15 seconds for 40
  panes); a tab closed before its pane's lookup comes back as a shell.
- `localStorage` is per mod: a renamed folder starts with an empty list.

## Done when

- `herdr-app check mods/reopen-tab` passes and starts no `hc` or `sh`.
- `node` can import `logic.js`, and `resumeArgv(["claude", "--chrome", "fix it"], "abc")`
  returns `["claude", "--chrome", "--resume", "abc"]`.
- Close a tab with two shell panes in different folders, press ⌘⇧T: the tab comes back in
  its space with its name and both panes, each in its folder.
- Close a Claude Code tab that has a reply in it, press ⌘⇧T: it comes back running
  `claude --resume <its session id>` and shows the earlier conversation.
- Close two tabs, press ⌘⇧T twice: they come back newest first.
- With nothing closed, ⌘⇧T shows "No closed tabs to reopen".
- Quit and restart Herdr: ⌘⇧T still reopens a tab closed before the restart.
- A tab whose last terminal pane closes while a Files pane stays open is not added.
