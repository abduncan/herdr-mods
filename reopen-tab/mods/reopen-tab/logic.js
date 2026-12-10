// Pure helpers for reopen-tab. No imports: Node can load this file for tests.

export const SID = /^[A-Za-z0-9_-]{1,128}$/;
export const CAP = 20;

const BOOL_FLAGS = new Set([
  "--chrome",
  "--dangerously-skip-permissions",
  "--verbose",
  "--ide",
  "--strict-mcp-config",
]);

const VALUE_FLAGS = new Set([
  "--model",
  "--permission-mode",
  "--add-dir",
  "--agent",
  "--settings",
  "--mcp-config",
  "--fallback-model",
]);

// Flags whose following value must be dropped with them.
const DROP_VALUE_FLAGS = new Set(["--resume", "-r", "--continue", "-c", "--session-id"]);

export function isClaudePane(p) {
  if (!p) return false;
  return p.program?.key === "claude" || p.app === "claude" || p.app === "claude-code";
}

export function claudeArgs(fgArgv) {
  if (!Array.isArray(fgArgv)) return [];
  const out = [];
  for (let i = 1; i < fgArgv.length; i++) {
    const item = fgArgv[i];
    if (typeof item !== "string") continue;
    if (!item.startsWith("-")) continue; // positional (a prompt)

    const eq = item.indexOf("=");
    if (eq > 0) {
      // --flag=value stays one item; only kept value flags survive.
      if (VALUE_FLAGS.has(item.slice(0, eq))) out.push(item);
      continue;
    }

    if (BOOL_FLAGS.has(item)) {
      out.push(item);
      continue;
    }

    if (VALUE_FLAGS.has(item)) {
      const next = fgArgv[i + 1];
      if (typeof next === "string" && !next.startsWith("-")) {
        out.push(item, next);
        i++;
      }
      continue;
    }

    if (DROP_VALUE_FLAGS.has(item)) {
      // Skip the value that belongs to the dropped flag.
      const next = fgArgv[i + 1];
      if (typeof next === "string" && !next.startsWith("-")) i++;
      continue;
    }
    // Every other flag is dropped.
  }
  return out;
}

export function resumeArgv(fgArgv, sessionId) {
  if (typeof sessionId !== "string" || !SID.test(sessionId)) return null;
  return ["claude", ...claudeArgs(fgArgv), "--resume", sessionId];
}

export function snapshotTabs(spaces, panes, info, now) {
  const out = {};
  if (!Array.isArray(spaces)) return out;

  const byTab = new Map();
  if (Array.isArray(panes)) {
    for (const p of panes) {
      if (!p || p.terminal == null) continue;
      if (!byTab.has(p.tab)) byTab.set(p.tab, []);
      byTab.get(p.tab).push(p);
    }
  }

  for (const space of spaces) {
    if (!space || space.machine != null) continue; // this computer only
    const tabs = Array.isArray(space.tabs) ? space.tabs : [];
    for (const tab of tabs) {
      const ps = byTab.get(tab.id) ?? [];
      if (ps.length === 0) continue; // tabs with no terminal panes are left out
      const entries = ps.map((p) => {
        const got = info && typeof info === "object" ? info[p.terminal] : undefined;
        return {
          cwd: typeof p.cwd === "string" ? p.cwd : null,
          claude: isClaudePane(p),
          sessionId: got && typeof got.sessionId === "string" ? got.sessionId : null,
          argv: got && Array.isArray(got.argv) ? got.argv : null,
        };
      });
      out[tab.id] = {
        tab: tab.id,
        space: space.id,
        spaceName: space.name,
        name: tab.name,
        named: tab.named,
        index: tab.index,
        at: now,
        panes: entries,
      };
    }
  }
  return out;
}

// `live` is the set of tab ids that still exist: a Set, or a plain object keyed by tab id.
// Null (or anything else) means no tab is live, so every snapshot counts as closed.
export function closedSince(prev, live) {
  if (!prev || typeof prev !== "object") return [];
  const isSet = live instanceof Set;
  const isObject = live != null && typeof live === "object" && !Array.isArray(live);
  const alive = (id) => (isSet ? live.has(id) : isObject ? id in live : false);
  return Object.values(prev)
    .filter((snap) => snap && !alive(snap.tab))
    .sort((a, b) => b.index - a.index);
}

export function pushClosed(stack, items, cap = CAP) {
  const base = Array.isArray(stack) ? stack : [];
  const add = Array.isArray(items) ? items : [];
  const all = [...base, ...add];
  const keep = Number.isInteger(cap) && cap >= 0 ? cap : CAP;
  return keep === 0 ? [] : all.slice(-keep);
}

export function reopenPlan(snap, spaceIds, focusedSpace) {
  const s = snap ?? {};
  const ids = Array.isArray(spaceIds) ? spaceIds : [];
  const space = ids.includes(s.space) ? s.space : (focusedSpace ?? null);
  const name = s.named === true ? s.name : null;
  const index = typeof s.index === "number" ? s.index : null;
  const panes = Array.isArray(s.panes) ? s.panes : [];

  if (panes.length === 0) {
    return { space, name, index, first: { folder: null, argv: null }, rest: [] };
  }

  const entries = panes.map((p) => ({
    folder: typeof p.cwd === "string" && p.cwd.length > 0 ? p.cwd : null,
    argv: p.claude ? resumeArgv(p.argv, p.sessionId) : null,
  }));

  return { space, name, index, first: entries[0], rest: entries.slice(1) };
}
