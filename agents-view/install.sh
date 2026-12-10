#!/bin/sh
set -eu
source_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
app_dir=${HERDR_APP_HOME:-$HOME/.config/herdr-app}
mod_dir=$app_dir/mods/agent-tree
toast_dir=$app_dir/mods/agent-tree-toast

# Validate every destination before copying either mod. Adopt an older unmarked
# installation only when all its runtime files exactly match this package.
preflight() {
  destination=$1
  origin=$2
  shift 2
  if [ -L "$destination" ] || { [ -e "$destination" ] && [ ! -d "$destination" ]; }; then
    printf '%s\n' "Refusing to replace $destination; choose a free mod name or move it aside." >&2
    exit 1
  fi
  [ -d "$destination" ] || return 0
  if [ -f "$destination/.agents-view-installed" ] && [ "$(cat "$destination/.agents-view-installed")" = herdr-agents-view ]; then
    return 0
  fi
  for file in "$@"; do
    if ! cmp -s "$origin/$file" "$destination/$file"; then
      printf '%s\n' "Refusing to overwrite an unrecognized mod at $destination. Back it up and move it aside first." >&2
      exit 1
    fi
  done
}
preflight "$mod_dir" "$source_dir/mods/agent-tree" main.js tree.js follow.js details-view.js discover.py details.py mod.json
preflight "$toast_dir" "$source_dir/mods/agent-tree-toast" main.js content.js mod.json
mkdir -p "$mod_dir" "$toast_dir"
for file in main.js tree.js follow.js details-view.js discover.py details.py mod.json; do
  cp "$source_dir/mods/agent-tree/$file" "$mod_dir/$file"
done
for file in main.js content.js mod.json; do
  cp "$source_dir/mods/agent-tree-toast/$file" "$toast_dir/$file"
done
printf '%s\n' herdr-agents-view > "$mod_dir/.agents-view-installed"
printf '%s\n' herdr-agents-view > "$toast_dir/.agents-view-installed"
herdr-app check "$mod_dir"
herdr-app check "$toast_dir"
printf '%s\n' "Installed agent-tree and agent-tree-toast. Follow the package README to select them in your personal layout."
