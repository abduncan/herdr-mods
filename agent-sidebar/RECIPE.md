# Agent sidebar

Herdr's default window (`main`) with a sidebar made for watching many agents.
A search box at the top opens agent search (⌘K). Each space has a chevron that
unfolds it into its sessions: every terminal in its tabs, the helpers each agent
started under it, and a live status mark on each. Drag a session onto another
space to move it there. "Expand all" opens every space
at once. The Agents list gets filter chips (All, Needs, Done, Working, Idle) with
counts. Hovering a Claude Code agent shows a button that opens its sub-agents
window. Everything else, from the tab bar to the panes and the Files and Changes
panel, is Herdr's own.

![Agent sidebar](preview.png)

## What you see

The window, left to right:

- **Sidebar**, 268px wide on `chrome`.
- **Work area.** A 46px tab bar (Herdr's `sheet-tabs`), then the sheet: a card
  with 11px corners on `background`, with 8px of `chrome` to its right and below
  it. It holds the shown tab's panes, with 32px headers (Herdr's `sheet-pane`),
  1px gaps, a 1px `accent` line on the focused pane, and the other panes faded
  15%. A Files or Changes panel opens from the tab bar to the sheet's right:
  368px wide, 280 to 900px.
- No system title bar. On macOS the window buttons sit at 12, 16.

The sidebar, top to bottom: a 46px top row; Spaces and Agents, sharing the rest
with equal weights (each at least 90px) and a draggable 1px `border` line
between them that turns `accent` on hover and while dragged; a 32px footer.
Base text is 13px. Parts marked **New** are what this layout adds to Herdr's
sidebar.

**Top row.** 11px top padding, 10px left, 8px right, 3px gaps. The search box,
then the fold button.
- **New: search box.** 28px tall, fills the row, 9px side padding, 8px gaps, 7px
  corners, `hover` background, `dim` text. On hover: `selected` background,
  `foreground` text. Herdr's logo (`frame/welcome/herdr.png`) at 16px with 4px
  corners, then "Search agents" at 12.5px, truncated. At the right, in 11px, the
  key bound to `mod.open:agent-search` in the `global` section of keys.json
  ("⌘K" on macOS, "Ctrl ⇧ K" elsewhere). With several bound, macOS shows the
  one using ⌘ and other systems the one without it. The key shows only when one
  is bound and the sidebar is at least 210px wide. Herdr's box read "Search or run" and showed the palette key.
- **Fold button.** 26px square, 7px corners, the `sidebar` icon at 15px in
  `dim`. On hover: `hover` background, `foreground`. Tooltip "Fold sidebar", or
  "Hide sidebar" when the Sidebar button option is Hide.
- On macOS with window buttons (not full screen), the buttons take the row's
  left side. The row holds only the fold button, at the right. The search box
  moves to the top of the Spaces part, with 8px side padding.

**Spaces heading.** 30px tall, 8px padding plus 8px margin. "Spaces" in 11.5px
medium `dim` on the left. On the right, 2px apart:
- **New: "Expand all".** 22px tall, 6px side padding, 6px corners, 11px normal
  weight, `dim`. On hover: `hover` background, `foreground`. It reads
  "Collapse all" when every space is open. Hidden when there are no spaces.
- The "+" New space button (26px, like the fold button).

**Space rows.** 30px tall (28px for a worktree), 8px side padding, 7px corners.
The shown space has a `selected` background; the others show `hover` on hover.
Left to right, 9px gaps:
- **New: chevron.** 12 × 18px, 4px corners, `chevron-right.svg` when closed and
  `chevron-down.svg` when open, at 11px. `dim` when closed, `muted` when open,
  `foreground` on hover. A -4px right margin pulls it close to the mark.
  Tooltip "Show sessions" or "Hide sessions".
- The mark. Space marks "Color": a 9px square with 3px corners in the space's
  color, in a 15px slot, or its leading emoji at 13px. "Letter": an 18px square
  with 5px corners holding its first letter or emoji in 10.5px bold.
- The name, `foreground` for the shown space, `muted` otherwise, truncated,
  never narrower than 48px.
- At the right, 11.5px `dim`: what is unusual about its git, such as
  "api · spike ↑2 ↓1". The repo is left out when the name says it; `main` and
  `master` are left out.
- A worktree space sits under its checkout: 22px indent, the chevron, then
  `branch.svg` at 13px `dim` in place of the mark.

When there are other machines, the spaces are grouped under a 26px header per
machine, as in Herdr's sidebar.

**New: sessions.** An open space lists its sessions right under its row. There
is one row per terminal pane in each tab, tabs in order. A tab with no terminal
pane gets one row of its own. Each terminal's helpers follow it. The space and
its sessions form one group with 2px padding below.
- **Session row.** 26px tall, 7px corners, 12.5px text, 9px gaps, 8px right
  padding. Its left padding is 25px (69px under a worktree), so its mark sits
  under the space's mark (or branch icon). Left to right:
  - A 15px slot. An agent, or a pane that reports a status, gets its compact
    status mark (below). A plain shell gets `terminal.svg` at 12px `dim`.
  - The title, truncated. An agent: its terminal title with leading status
    marks stripped, else its pane name, its program's name, or "Agent". A shell:
    its pane name, else its title (unless that is just the terminal's address),
    its program's name, or "Shell". A tab with only a mod pane: the pane's name
    or the mod's. `foreground` for the focused pane of the shown tab and for
    blocked or done sessions; `muted` otherwise.
  - For a shell: "· " and its folder's name in `dim`, when that differs from
    the title.
  - At the right, 11px `dim`, at most 90px: the tab's name if someone named it,
    else "tab 2" when the space has more than one tab.
  - The focused pane's row has a `hover` background. Every row shows `hover`
    on hover.
  - Tooltip: the title, folder, tab and agent's program, joined by " · ".
- **Helper row.** A terminal an agent started (its `parent`), under that agent's
  session. 24px tall, 12px text, 7px gaps. Indented 14px more than the session
  row per level, down to 3 levels. Its compact status mark, its program's icon
  at 13px, then its name (else its title, program name or address) in `muted`.
  Tooltip "Helper · " and its address.

**Agents heading** (as in Herdr). "Agents" and the count, plus "2 need you" in
`blocked` when grouped by space. On the right, the sort button: `clock` for
Priority, `layers` for Grouped by space.

**New: filter chips.** One row right under the heading, shown when there is at
least one agent. 10px side padding, 4px bottom padding, 1px gaps; it wraps when
the sidebar is narrow. Five chips: All, Needs, Done, Working, Idle. Each chip is
22px tall, 5px side padding, 3px gap, 6px corners, 11px text: the label, then
its count in `dim` (All shows no count, which keeps the row on one line). The label is `foreground` on a `selected` background for the
chosen chip. Otherwise it is `dim` when the count is 0, else Needs `blocked`,
Done `done`, Working `working`, All and Idle `muted`. Hover shows `hover`.
Tooltips give the full names ("Needs you").

When no agent matches, a line reads `Nothing under "Done" right now.` (the
Needs chip says "Needs you" here), 12px `dim`, 16px side and 4px top padding.

**Agent rows** (as in Herdr). 30px tall, 7px corners: program icon, title,
machine, helper fold, time since the status last changed, status mark. Helpers
hang under their agent with tree lines. On hover the time gives way to the pin
button.
- **New: sub-agents button.** On hover, Claude Code rows (program key `claude`)
  also show `layers.svg` at 13px, before the pin button. 2px padding, 4px
  corners, `dim`; on hover `hover` background and `foreground`. Tooltip
  "Sub-agents and workflows".

**Footer** (as in Herdr). A 1px `border` line on top. On the left, the machine
button: `monitor` or `server` at 15px, "This computer" or the machine's name in
12.5px `muted`, and a 13px chevron. On the right, the settings button, with a
5px `accent` dot when an app update is ready.

**Rail.** Under 160px wide the sidebar folds to Herdr's rail: 44px (76px on
macOS). Spaces show as marks, agents as icons. The rail has no search box,
"Expand all", chevrons, sessions or chips.

## How it behaves

**Statuses.** The same marks everywhere in the sidebar:
- **Needs you** (`blocked`): a pill 18px tall with 5px corners, `blocked` text
  on `blocked` at 15% alpha, 10.5px semibold, reading "Needs you". The compact
  pill reads "!". Session, helper and rail rows use the compact one; so do
  unpinned agent rows when sorted by priority, where the section already says it.
- **Working:** `spinner.svg` at 12px in `working`, one turn every 900 ms.
- **Done** (finished while you weren't looking): a 7px dot in `done`. It turns
  idle once you look.
- **Idle:** a 7px ring with a 1.5px `idle` border (`dim` if the theme has no
  `idle`).
- No status: an empty slot.
- A helper whose terminal status is `error` shows Needs you; a done helper
  shows idle.

**Search.** Clicking the box, or pressing ⌘K, opens `agent-search`: a popup at
the top of the window. Running it again closes it. The command palette is the
last row of that popup, and its own key still works.

**Spaces.** As in Herdr: click a row to show that space, right-click for its
menu (Rename, New worktree, Open worktree, Remove worktree, Color, Close), drag
to reorder it within its machine.
- Click a chevron to open or close that space. It does not select the space or
  start a drag.
- Open spaces are saved in the mod's `localStorage` under `spaces.open` and
  stay open across restarts. New spaces start closed.
- "Expand all" opens every space, on every machine. "Collapse all" closes them
  all.
- Click a session to go there: `pane.focus` with its pane, which also switches
  space and tab. A tab-only row runs `tab.select`.
- Click a helper: `pane.focus` with its terminal if it has a pane, else
  `terminal.peek`.
- **New: drag a session to another space.** Press a session row and move 5px:
  the row fades to 45% and the rows show the grabbing cursor. Over another space
  on the same machine (its row or any of its sessions), that space's row gets a
  `hover` background, a 1px `accent` ring with 7px corners, its name in
  `foreground`, and "Move here" in 11.5px `accent` where its git tail was. Its own
  space and other machines' spaces don't light up. Releasing there moves the
  session into a new tab of that space and opens that space; releasing anywhere
  else cancels. The tab keeps its name when the session was its only pane, and
  the pane keeps its name. Moving the session you are in takes you with it.
  Moving a space's last session closes that space (Herdr has no empty spaces).
  Mod panes, empty tabs and helpers don't drag.
- Sessions update live as panes open and close and titles, folders and
  statuses change.
- Helpers in an open space always show. The Helpers option and helper folds in
  the Agents list don't apply here.

**Filter chips.**
- Click a chip to show only the agents in that state. An agent's state is the
  most urgent of its own and its helpers'. Click the chosen chip again, or All,
  to show everything.
- The choice is kept in memory. It survives layout switches; a restart (or a
  reload of the mod) goes back to All.
- Counts count the list's top-level rows. A helper that is itself an agent
  counts with its parent, not on its own, unless it is pinned.
- The focused agent always stays in the list. Looking at a done agent turns it
  idle, and it should not vanish while you look.
- While a filter is on, every group shows open, the Idle section and folded
  space groups included. Pinned agents still come first.
- `agent.next`, `agent.prev` and `agent.select` follow the shown list first.
  Herdr puts the hidden agents after them.
- The rail ignores the filter and shows every agent.

**Sub-agents button.** Click it to open `agent-runs` for that agent: a floating
window, 480 × 520, titled with the row's space and label. It stays open until
closed. Opening it for another agent replaces it in the same spot. The click
does not focus the agent.

**As in Herdr.** Click an agent to focus its pane. Pin and unpin from the row.
Click the program icon or the chevron to fold helpers. The sort popup switches
between Priority (sections Pinned, Needs you, Done, Working, Idle; Idle starts
closed) and Grouped by space. Times refresh every 30 seconds. The machine button
lists machines, with Add machine and Manage machines. The fold button folds the
sidebar to the rail, or hides it, per the Sidebar button option; when hidden, an
8px margin takes its place. The sidebar remembers its width. The first time,
it takes the width you had on `main`.

**Options.** Settings > Look shows main's four options for this layout: Pane
gaps (Off, 4, 8, 12), Sidebar button (Fold to rail, Hide), Space marks (Color,
Letter) and Helpers (Show, Folded).

## Built from

The folder:
- `layouts/agent-sidebar.json`
- `mods/sheet-side-filter/`: `mod.json`, `main.js`, `sidebar.js`, `spaces.js`,
  `agents.js`, `menus.js`, `shortcut.js`
- `mods/agent-search/` and `mods/agent-runs/`: bundled. Each has its own recipe.
- `keys.json`: `{ "global": { "cmd-k": "mod.open:agent-search", "ctrl-shift-k": "mod.open:agent-search" } }`

**Quickest path** on Herdr 0.1.20:
```sh
herdr-app do layout.clone '{"name":"main","as":"agent-sidebar"}'
herdr-app do mod.clone '{"name":"sheet-side","as":"sheet-side-filter"}'
```
Point the layout's four `sheet-side` blocks at `sheet-side-filter`, then make
the code changes below. `mod.clone` renames the mod's popups that open itself.

**Layout.** It is main.json from 0.1.20 with two changes: the four sidebar
blocks name `sheet-side-filter`, and `cloned_from: { "name": "main", "version": "0.1.20" }`.
```
root  row: background chrome, titlebar none, traffic_lights [12, 16],
      terminal_padding [6, 18], preview "mods/sheet-tabs/preview.svg", options
├ sidebar  column 268px, min 44, max 480, resizable false
│ ├ sidebar-top     block 46px, window_drag    sheet-side-filter {part: "top"}
│ ├ sidebar-lists   column, divider {1, border, hover accent, active accent}
│ │ ├ spaces        block weight 1, min 90     sheet-side-filter {part: "spaces"}
│ │ └ agents        block weight 1, min 90     sheet-side-filter {part: "agents"}
│ └ sidebar-footer  block 32px                 sheet-side-filter {part: "foot"}
└ work  column, resizable false
  ├ tabs       block 46px, window_drag         sheet-tabs
  ├ work-body  row, resizable false
  │ ├ sheet-left-margin   row 8px, hidden
  │ ├ sheet  row: background background, corners [11, 11, 11, 11] outside chrome,
  │ │        divider {1, border}
  │ │ ├ main   block, background border: { tab: "active", pane: {...} }
  │ │ └ panel  column 368px, min 280, max 900, hidden, padding [1, 0]
  │ │   └ panel-body  stack, active files: files {bare: true}, changes {bare: true}
  │ └ sheet-right-margin  row 8px
  └ work-bottom  row 8px
```
The pane style: header `sheet-pane`, 32px, `program_background: true`;
`background: "background"`; border 1px `background`; focus 1px `accent`;
`focus_lone: false`; `veil: 0.15`; `gap: 1`; `lone: true`. The options, as
in main: `pane_gaps` (`set` patches `sheet`, `main` and `panel` for 4, 8 and 12),
`sidebar_button` (`rail`, `hide`), `space_marks` (`color`, `letter`), `helpers`
(`show`, `folded`).

**`sheet-side-filter`**, `mod.json` `{ "place": "none" }`. One view; `props`
picks the role:
- `part`: `"top"` (search box and fold button), `"spaces"`, `"agents"`,
  `"foot"`.
- `menu`: `"machines"`, or `"space"` with `space: <id>`, for the popups it opens
  of itself (`openOverlay({ mod: "sheet-side-filter", kind: "popup", ... })`,
  220 × 320 and 216 × 260).

Changes from Herdr's `sheet-side` (`menus.js`, `sidebar.js` and `mod.json` are
unchanged; `shortcut.js` is new):
- `main.js`
  - `search()`: the hint is `pickBinding()` (from `shortcut.js`) over the
    `global` keys whose action is `mod.open:agent-search`: on macOS the first
    using `cmd`, `super`, `win`, `platform` or `secondary`, elsewhere the first
    using none of `cmd`, `super`, `win`, `platform`, else the first one; the click runs
    `run("mod.open", { name: "agent-search" })`; the label is "Search agents".
  - `openAll()`: the "Expand all" / "Collapse all" button. It calls
    `spaces.setOpen([])` or `setOpen(allSpaces.map(s => s.id))`.
  - The Spaces heading holds `openAll` and "+" in an `h_flex` with 2px gaps.
  - `filterChips()`: chip clicks run `setFilter(active ? "all" : f.id)`.
    The count is left off the All chip.
  - `agentList()` computes `rows` first (that fills `counts`), then draws the
    chips and the empty line.
  - The footer's machines popup names `sheet-side-filter`.
- `agents.js`
  - Exports `FILTERS` (`all`, `blocked`, `done`, `working`, `idle`) and
    `activeFilter()` and `setFilter(id)` over a module-level
    `let filterId = "all"`. Also
    exports `clean`, `appIcon` and `mark` for `spaces.js`.
  - `rows()`: the filter is `all` on the rail. It sets
    `this.counts = { all, blocked, done, working, idle }` from the top-level
    rows' rolled-up state (none counts as idle). It keeps rows that match or
    are focused, and calls `setAgentOrder` with the kept rows. Groups are open
    when the filter isn't `all`.
  - `row()`: the hover button for `a.program?.key === "claude"`:
    `openOverlay({ mod: "agent-runs", kind: "window", key: "agent-runs", width: 480, height: 520, props: { agent: a.address, title } })`,
    with `title` = space name and label joined by " · ". The click calls
    `cx.stop_propagation()`.
- `spaces.js`
  - `this.open`: a `Set` from `localStorage` `spaces.open`, saved on every
    change (not while `checking()`). `toggleOpen(id)` and `setOpen(ids)`.
  - `sessionContext()`, read once per draw when anything is open:
    `panes()`, agents by pane from `agents()`, and live `terminals()` grouped
    by `parent`.
  - `sessions(space)`: tabs by `index`; per tab, its panes with a `terminal`,
    each followed by its helpers (depth 1 to 3); a tab without one gives one row.
  - `sessionRow()`, `row()` with the chevron (its mouse-down and click both stop
    propagation), and `grouped()`, which wraps an open space's row and sessions
    in one `v_flex`. The list scrolls to the shown space by child index, so
    each space must stay one child.
  - Session drag: `this.drag` (terminal, pane, source space and machine, tab and
    pane names, start point, `moved`), `this.dropOn` (target space id),
    `this.moving` (terminals in flight). A session row's mouse-down starts it;
    the list's `on_window_mouse_move` starts the drag past 5px and clears the
    target outside the list; space, session and helper rows' `on_mouse_move`
    set the target (`canDrop`: another space, same machine); the list's
    `on_window_mouse_up` drops. `justDragged` keeps the release from also
    clicking.
  - `moveSession()`: Herdr has no "move tab to space" command, and a terminal
    without a pane shows wherever its `herdr.space` / `herdr.tab` labels say.
    So: `terminal.park` (pane goes, terminal keeps running, labels cleared);
    poll `hc get` until `herdr.space` is gone; `hc label <t> herdr.space=<target>
    herdr.tab=<new tb id>` (ids local to the machine); wait for the pane in that
    tab; then `tab.rename` / `pane.rename` / `pane.focus` as above. If anything
    fails after the park, it is labelled back into its old space (or kept as a
    tab) and a `notify` error says why.
  - The space menu popup names `sheet-side-filter`.

**`herdr` used:** `agents`, `terminals`, `panes`, `spaces`, `machines`,
`focused`, `keys`, `layout`, `layoutOptions`, `props`, `run`, `shared`,
`setShared`, `setAgentOrder`, `openOverlay`, `closeOverlay`, `exec`, `hc`,
`watchFolder`, `window`, `theme`, `updates`, `checking`; `localStorage`.

**Commands it runs:** `mod.open`, `pane.focus`, `tab.select`, `terminal.peek`,
`terminal.pin`, `space.select`, `space.move`, `space.new`, `space.rename`,
`space.close`, `app.settings`, `layout.resize`, `layout.show`, `layout.hide`.

**Saved state.** `localStorage`: `spaces.open` (new), `machines.folded`,
`machines.reconnecting`, `idle.open`, `helpers.folded`, `agents.changed`,
`agents.pendingPins`. Shared: `agents.sort`,
`space.colors`, `["sidebar.width", <layout>]`.

**Theme tokens:** `chrome`, `background`, `foreground`, `muted`, `dim`, `hover`,
`selected`, `accent`, `border`, `popover`, `raised`, `input`, `blocked`, `done`,
`working`, `idle`, `unknown`, `ansi1` to `ansi6`.

**Art:** none of its own. Icons from Herdr's `workspace-chrome` mod
(`mods/workspace-chrome/<name>.svg`): `sidebar`, `settings`, `plus`, `monitor`,
`server`, `chevron-down`, `chevron-right`, `spinner`, `layers`, `clock`, `pin`,
`pin-off`, `terminal`, `branch`, `git-branch`, `check`, `circle-check`,
`square-pen`, `x`. The logo is Herdr's `frame/welcome/herdr.png`.

## Watch out

- **Derived work.** The layout and `sheet-side-filter` are modified copies of
  Herdr's shipped `main` layout and `sheet-side` mod (herdrdev/herdr-app,
  Apache-2.0), as of 0.1.20. `sheet-side` itself adapts Herdr's `spaces` and
  `agents` mods. Keep the license notice with them.
- **Herdr's mods it assumes.** The layout uses `sheet-tabs`, `sheet-pane`,
  `files` and `changes`, and borrows `mods/sheet-tabs/preview.svg` as its
  Settings picture. The code uses `workspace-chrome` (icons), `agents` (the sort
  popup, `openOverlay({ mod: "agents", props: { sortMenu: true } })`),
  `machine-add` (the logout warning and Add machine) and `worktree` (the space
  menu's worktree items). It also loads Herdr's `frame/welcome/herdr.png`. It
  does not use `sheet-side`, `spaces`, `tabs` or `pane`. On a later Herdr,
  check these still exist with the same props.
- **Programs it runs.** All of these come from Herdr's sidebar; the new parts
  add none.
  - `hc machine ls --json` every 15 s while the window is visible, and when the
    machines popup opens.
  - `hc machine rm` and `hc machine add` when you click Connect on a machine
    that was rebuilt.
  - `hc label <address> herdr.pinned=1` (or empty) to pin and unpin.
  - In each space's current folder, on that space's machine: `git rev-parse`
    (`--show-toplevel`, `--git-common-dir`), `git symbolic-ref -q HEAD` and
    `git rev-list --left-right --count HEAD...@{upstream}`. At most 6 folders
    at once. Again when a command or an agent's turn ends there, when a local
    repo's git folder changes, when a machine comes back, and every 60 s for
    repos in view while the window is in front.
    The space menu runs the two `git rev-parse` again when it opens.
- **Files outside its folder.** Herdr's `workspace-chrome` icons and
  `frame/welcome/herdr.png`. Through git, the git data of the repos its spaces
  are in, and `watchFolder` on each local repo's git folder. It has no `fetch`
  of its own; other machines are reached through `hc` and `exec`. It writes
  only Herdr's own storage (`localStorage`, shared values).
- **The bundled mods do more.** `agent-search` and `agent-runs` run `hc get`,
  `hc read` and `python3`, and read Claude Code's files under `~/.claude`.
  `agent-search` writes an index under `~/.cache/herdr-agent-search`. Tell the
  person before adding them. See their recipes.
- **Names are wired in.** `sheet-tabs` and the sidebar find the nodes `sidebar`,
  `sheet-left-margin`, `panel` and `panel-body`, and the `files` and `changes`
  children, by id. Keep those ids. Renaming `sheet-side-filter` means changing
  the layout's four blocks and its two self-opening `openOverlay` calls
  (`main.js` footer, `spaces.js` `menu()`). Renaming `agent-search` or
  `agent-runs` means changing `main.js`, `agents.js`, `keys.json`, their
  `mod.json` palette entries.
- **Keep `cloned_from`.** `rememberWidth` reads it to take main's saved
  sidebar width the first time.
- **Keys.** `cmd-k` is for macOS and `ctrl-shift-k` for Linux and Windows;
  plain `ctrl-k` is left to shells. Both are bound everywhere, so on macOS
  `ctrl-shift-k` also opens search. The box's hint only looks in `global`, so a
  key in a `layout:` section works but shows no hint.
- **The filter resets.** It lives in memory on purpose: a saved filter left on
  "Working" hid agents after a restart with nothing saying why. Older builds
  saved it in `shared("agents.filter")`; that value is now ignored.
- **Counts can differ.** The heading counts every agent; All counts top-level
  rows, so helpers that are agents show in the heading only.
- **Fresh storage.** `localStorage` belongs to this mod, so open spaces,
  machine folds, helper folds, the Idle section and status times start fresh,
  not copied from Herdr's sidebar.
- **Sessions.** Mod panes in a tab that also has terminals are left out.
  Helpers stop at 3 levels. A helper given its own pane (`terminal.keep`) shows
  twice: as a session in its tab and as a helper under its parent.
- **Guard checks.** `herdr-app check` runs `init()`. The timers and `hc` calls
  sit behind `checking()`, and nothing is saved while checking. Keep it that way.
- **The sub-agents button** shows only on hover, only on Claude Code rows, and
  never on the rail or on helper rows. Herdr closes floating windows on a
  layout switch.
- **Settings name.** The root has no `title`, so Settings calls the layout
  "agent-sidebar".

## Done when

- `herdr-app check` passes for `mods/sheet-side-filter`, `mods/agent-search`
  and `mods/agent-runs`.
- `herdr-app do layout.switch '{"name":"agent-sidebar"}'` shows Herdr's main
  window, with this sidebar.
- The top of the sidebar reads "Search agents", with "⌘K" ("Ctrl ⇧ K" on Linux
  and Windows) at the right when the sidebar is 210px or wider. Clicking it, or pressing ⌘K, opens the agent
  search popup; pressing ⌘K again closes it.
- Each space row has a right chevron, and the Spaces heading has "Expand all".
  Clicking a chevron lists that space's terminals under it without selecting
  the space, and the chevron points down.
- A shell session shows the terminal icon, its title and "· <folder>". An agent
  session shows its status mark, and the mark changes when the agent's status
  does. Clicking a session focuses that pane, in another space too.
- Drag a shell session from an open space onto another space's row. The row
  shows the accent ring and "Move here"; on release the session appears in a new
  tab there, with the same scrollback, and the target space opens.
- Start a helper from an agent (`hc run`). It appears under that agent's session
  with its own mark. Clicking it peeks at it.
- "Expand all" opens every space and turns into "Collapse all". After a
  restart, the same spaces are open.
- With agents running, the chips read All, Needs, Done, Working and Idle, with
  counts on all but All. Clicking Working leaves only working agents, plus
  the focused one. Clicking it again shows all. After a restart, All is
  chosen again.
- A filter that matches nothing shows `Nothing under "<name>" right now.`
- Hovering a Claude Code row shows the layers button. Clicking it opens a
  480 × 520 Sub-agents window for that agent. Other programs' rows show no
  such button.
- Folding to the rail hides the search box, chevrons, sessions and chips, and
  the rail lists every agent whatever the filter.
- Space marks set to Letter changes the space rows' marks. Session rows keep
  their status marks.
