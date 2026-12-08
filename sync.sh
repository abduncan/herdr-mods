#!/bin/sh
# Copy the installed mods and layout from this Mac's Herdr home into the repo folders.
set -e
cd "$(dirname "$0")"
H="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
copy() { mkdir -p "$2"; for f in "$H/mods/$1"/*; do case "${f##*/}" in gpui-kit.d.ts|herdr.d.ts|jsconfig.json) ;; *) cp "$f" "$2/" ;; esac; done; }
copy agent-search agent-search/mods/agent-search
copy agent-runs agent-runs/mods/agent-runs
for m in sheet-side-filter agent-search agent-runs; do copy "$m" "agent-sidebar/mods/$m"; done
cp "$H/layouts/${LAYOUT:-agent-sidebar}.json" agent-sidebar/layouts/agent-sidebar.json
git status --short
