#!/bin/sh
# Copy the installed mods and layout from this Mac's Herdr home into the repo folders.
set -e
cd "$(dirname "$0")"
H="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
copy() { mkdir -p "$2"; for f in "$H/mods/$1"/*; do case "${f##*/}" in gpui-kit.d.ts|herdr.d.ts|jsconfig.json) ;; *) cp "$f" "$2/" ;; esac; done; }
copy agent-search agent-search/mods/agent-search
copy agent-runs agent-runs/mods/agent-runs
copy reopen-tab reopen-tab/mods/reopen-tab
for m in sheet-side-filter agent-search agent-runs; do copy "$m" "agent-sidebar/mods/$m"; done
cp "$H/layouts/${LAYOUT:-agent-sidebar}.json" agent-sidebar/layouts/agent-sidebar.json
# reopen-tab ships separately: drop its block from the shared layout.
python3 - agent-sidebar/layouts/agent-sidebar.json <<'PY'
import re, sys
p = sys.argv[1]; s = open(p).read()
s = re.sub(r'"children": \[\s*\{\s*"id": "reopen-tab",\s*"type": "block",\s*"content": \{ "mod": "reopen-tab" \}\s*\}\s*\]', '"children": []', s)
open(p, "w").write(s)
PY
git status --short
