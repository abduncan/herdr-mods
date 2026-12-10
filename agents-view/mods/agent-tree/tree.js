// Pure tree assembly. Live core records own status; discovery only adds metadata.
export const rank = { blocked: 4, error: 4, done: 3, working: 2, idle: 1 };
export const state = value => value === 'error' ? 'blocked' : value ?? null;
export function modelLabel(value) {
  if (!value) return '';
  return value.replace(/^claude-/, '').replace(/-(\d)(?:-(\d))?(?=-|$)/, (_, a, b) => ` ${a}${b ? `.${b}` : ''}`)
    .replace(/-\d{8}$/, '').replace(/^gpt[- ]/i, 'GPT-').replace(/-(sol|astra|terra|luna)$/i, ' $1').replace(/\b(opus|sonnet|haiku|sol|astra|terra|luna)\b/gi, s => s[0].toUpperCase() + s.slice(1));
}
export const metadataLabel = node => [modelLabel(node.model), node.effort].filter(Boolean).join(' · ');
export const countNodes = nodes => nodes.reduce((sum, node) => sum + 1 + countNodes(node.children), 0);
export const urgency = node => Math.max(rank[node.status] ?? 0, ...node.children.map(urgency));
export function assemble(agentList, terminalList, discovered = {}) {
  const byAddress = new Map(terminalList.filter(t => t.state === 'live').map(t => [t.address, t]));
  const listed = new Map(agentList.map(a => [a.address, a]));
  const make = (terminal, ancestors = new Set()) => {
    const address = terminal.address;
    if (ancestors.has(address)) return null;
    const path = new Set([...ancestors, address]);
    const agent = listed.get(address);
    const meta = discovered[address] ?? {};
    const node = { id: address, address, agent, kind: 'terminal', title: terminal.name || agent?.pane_name || agent?.tab_name || terminal.title || terminal.program?.name || address,
      status: state(agent?.status ?? (typeof terminal.status === 'string' ? terminal.status : terminal.status?.state)),
      model: meta.model, effort: meta.effort, program: terminal.program ?? agent?.program, children: [] };
    const extras = new Map((meta.children ?? []).map(child => [child.id, child]));
    const records = terminal.records ?? {};
    const internal = new Map();
    for (const [id, record] of Object.entries(records)) {
      const info = extras.get(id) ?? {};
      internal.set(id, { ...info, id: `${address}:${id}`, recordId: id, address, kind: info.kind ?? 'agent',
        title: info.title || record.title || id, status: state(record.state), children: [] });
    }
    // Codex children have no OSC record; discovery supplies their explicit lifecycle.
    for (const [id, info] of extras) {
      if (!internal.has(id) && info.source === 'codex') internal.set(id, { ...info, id: `${address}:${id}`, recordId: id, address, children: [] });
    }
    for (const child of internal.values()) {
      let cursor = child.parentId;
      const seen = new Set([child.recordId]);
      let cyclic = false;
      while (cursor && internal.has(cursor)) {
        if (seen.has(cursor)) { cyclic = true; break; }
        seen.add(cursor); cursor = internal.get(cursor).parentId;
      }
      const parent = !cyclic && child.parentId ? internal.get(child.parentId) : null;
      (parent ? parent.children : node.children).push(child);
    }
    for (const candidate of byAddress.values()) {
      if (candidate.parent !== address) continue;
      const child = make(candidate, path);
      if (child) node.children.push(child);
    }
    return node;
  };
  // A pinned agent stays top-level even when it is a helper.
  const nested = address => {
    const seen = new Set([address]);
    let parent = byAddress.get(address)?.parent;
    while (parent && !seen.has(parent)) {
      if (listed.has(parent)) return true;
      seen.add(parent); parent = byAddress.get(parent)?.parent;
    }
    return false;
  };
  return agentList.filter(a => a.pinned || !nested(a.address)).map(a => make(byAddress.get(a.address) ?? { ...a, state: 'live' })).filter(Boolean);
}
