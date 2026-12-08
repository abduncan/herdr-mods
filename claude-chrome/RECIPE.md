# Claude Code with Chrome

Makes **Claude Code** in Herdr's "Start an agent" menu start as `claude --chrome`, so
every agent started from the menu has the Claude in Chrome browser tools. It is one
entry in `programs.json`, not a mod: there is no code and nothing new on screen.

![The menu item it changes](preview.png)

## What you see

The menu looks the same. "Claude Code" keeps its name, icon and tile, because
`programs.json` changes Herdr's built-in entries field by field and this one sets only
`run`. The agent it starts has the browser tools.

## Built from

- One file, `programs.json`, in the Herdr home (`~/.config/herdr-app`, or
  `HERDR_APP_HOME`):
  ```json
  { "programs": { "claude": { "run": ["claude", "--chrome"] } } }
  ```
- If `programs.json` already exists, add the `"claude"` entry inside its `programs`
  object instead of replacing the file.
- Herdr reads it live: no restart.

## Watch out

- `--chrome` needs the Claude in Chrome extension installed and connected to this
  Claude Code login.
- It covers the menu only. Agents started another way (typing `claude` in a terminal,
  `tab.new` with its own `argv`) get whatever they are started with.
- Claude Code can also turn Chrome on for every start: `/chrome` → enabled by default,
  stored as `claudeInChromeDefaultEnabled` in `~/.claude.json`. That covers plain
  `claude` in any terminal; this entry covers Herdr's menu whatever that setting is.
- The launcher runs `claude` through a login shell, so `claude` must be on the login
  `PATH`. Herdr does not expand aliases: to add more flags, use a script or shell
  function, or list them in `run`.

## Done when

- `herdr-app status` shows no errors.
- **+** → Claude Code starts an agent, and `ps -o command= -p <its pid>` shows
  `claude --chrome`.
- Asked to list its Chrome tabs, the new agent answers with the tabs instead of saying
  it has no browser tools.
