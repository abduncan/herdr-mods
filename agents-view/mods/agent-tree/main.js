import { View, div, image, svg } from 'gpui-kit';
import { h_flex, v_flex } from 'gpui-base';
import { agents, terminals, focused, run, theme, shared, setShared, setAgentOrder, layout, window, checking, exec, appHome, props, openOverlay } from 'herdr';
import { assemble, countNodes, metadataLabel, urgency } from './tree.js';
import { HelperDetails } from './details-view.js';

const ICONS = 'mods/workspace-chrome/';
const find = (node, id) => node?.id === id ? node : (node?.children ?? []).map(child => find(child, id)).find(Boolean);
const narrow = () => (find(layout(), 'sidebar')?.size?.px ?? Infinity) < 160;
const sections = { 4: ['Needs you', 'blocked'], 3: ['Done', 'done'], 2: ['Working', 'working'], 1: ['Idle', 'idle'] };
function stored(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback; } catch { return fallback; }
}
const cleanTitle = value => (value ?? '').replace(/^\[ [!.] \]\s*/, '').replace(/^[✋⏳✦⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]\s*(?:[-·]\s*)?/u, '').trim();
function titleFor(node) {
  const a = node.agent;
  if (!a) return cleanTitle(node.title);
  const tab = a.tab_name;
  const title = cleanTitle(a.pane_name || a.title);
  const informative = title && title !== a.address && title !== a.program?.name && !/^[~/]|^[A-Za-z]:\\/.test(title);
  return a.pane_name || (tab && !/^\d+$/.test(tab) && tab !== a.program?.name ? tab : informative ? title : a.space_name || tab || node.title);
}
function mark(t, status) {
  const slot = h_flex().w(14).h(18).flex_none().items_center().justify_center();
  if (status === 'working') return slot.tooltip('Working').child(svg(ICONS + 'spinner.svg').size(12).text_color(t.working).spin(900));
  const dot = div().size(6).rounded_full();
  return slot.tooltip(status === 'blocked' ? 'Needs you' : status === 'done' ? 'Done' : status === 'idle' ? 'Idle' : 'Status not reported')
    .child(status === 'idle' ? dot.border(1.3).border_color(t.idle ?? t.dim) : dot.bg(t[status] ?? t.dim));
}
function programIcon(program, t) {
  if (!program?.icon) return svg(ICONS + 'layers.svg').size(14).text_color(t.dim);
  return program.tint ? svg(program.icon).size(14).text_color(t.foreground) : image(program.icon).size(14);
}
export default class AgentTree extends View {
  init(_props, cx) {
    if (props()?.helper) { this.details = new HelperDetails(); this.details.init(props(), cx); return; }
    const choices = stored('folds', {});
    this.folds = choices && typeof choices === 'object' && !Array.isArray(choices) ? choices : {};
    this.activeOnly = stored('activeOnly', false) === true;
    this.discovered = {};
    this.selected = null;
    this.busy = false;
    this.error = null;
    if (checking()) return;
    this.refresh(cx);
    cx.timer.every(5000, cx => { if (window()?.visible) this.refresh(cx); });
  }
  close() { if (this.details) this.details.close(); }
  refresh(cx) {
    if (this.busy || checking()) return;
    const snapshot = terminals().filter(t => t.state === 'live' && !t.address.includes('/')).map(t => ({ address: t.address, argv: t.argv, cwd: t.cwd, foreground: t.foreground, records: t.records }));
    this.busy = true;
    cx.spawn(async cx => {
      try {
        const result = await exec('python3', [appHome() + '/mods/agent-tree/discover.py', JSON.stringify(snapshot)], { timeout: 12000 });
        if (result.code !== 0) throw new Error('Metadata helper failed. Check that Python 3 is installed.');
        const data = JSON.parse(result.stdout);
        if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Metadata helper returned an invalid result.');
        const current = new Map(terminals().map(t => [t.address, t.foreground?.pid]));
        // Discard results if an address has switched to a different process mid-read.
        this.discovered = Object.fromEntries(snapshot.filter(t => current.get(t.address) === t.foreground?.pid).map(t => [t.address, data[t.address] ?? {}]));
        this.error = null;
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Metadata unavailable';
        this.discovered = {};
      } finally { this.busy = false; cx.notify(); }
    });
  }
  toggle(id, cx) {
    this.folds[id] = !this.folds[id];
    localStorage.setItem('folds', JSON.stringify(this.folds));
    cx.notify();
  }
  control(t, id, text, action, selected = false) {
    return h_flex().id(id).h(24).px(6).gap(4).rounded(4).items_center().cursor_pointer()
      .text_size(11).text_color(selected ? t.accent : t.muted).hover(s => s.bg(t.hover).text_color(t.foreground))
      .on_click((_e, cx) => action(cx)).child(text);
  }
  row(node, depth, parent, t) {
    const internal = node.kind !== 'terminal';
    const hasChildren = node.children.length > 0;
    // A helper asking for input stays visible even after its family was folded.
    const forced = node.children.some(child => urgency(child) === 4);
    const folded = this.folds[node.id] === true && !forced;
    const on = internal ? this.selected === node.id : node.agent?.focused || focused()?.terminal === node.address;
    const meta = metadataLabel(node) || (node.kind === 'shell' ? 'Shell' : '');
    const label = titleFor(node);
    const focus = () => {
      this.selected = internal ? node.id : null;
      if (internal) openOverlay({ mod: 'agent-tree', kind: 'window', key: `helper-${node.id}`, width: 760, height: 580, props: { helper: true, address: node.address, recordId: node.recordId, source: node.source, title: label, model: node.model, effort: node.effort, status: node.status } });
      else run(node.agent ? 'pane.focus' : 'terminal.peek', { terminal: node.address });
    };
    const row = h_flex().id(`agent-tree-${node.id}`).h(45).px(8).gap(8).rounded(6).flex_none().items_center().cursor_pointer()
      .when(Boolean(on), el => el.bg(t.selected)).hover(s => s.bg(t.hover)).on_click((_e, cx) => { focus(); cx.notify(); })
      .tooltip([label, meta, node.agent?.space_name, node.address, internal ? 'View helper output' : null].filter(Boolean).join(' · '));
    if (depth) row.child(h_flex().w(Math.min(depth, 8) * 16 - 8).h(45).flex_none().justify_end()
      .child(div().w(8).h(23).border_l(1).border_b(1).border_color(t.border)));
    row.child(h_flex().id(`fold-${node.id}`).w(12).h(24).flex_none().items_center().justify_center().text_color(t.dim)
      .when(hasChildren, el => el.tooltip(folded ? 'Show helpers' : 'Hide helpers').hover(s => s.text_color(t.foreground))
        .on_click((_e, cx) => { cx.stop_propagation(); this.toggle(node.id, cx); })
        .child(svg(ICONS + `chevron-${folded ? 'right' : 'down'}.svg`).size(12))));
    // Keep parent avatars and helper glyphs aligned with the approved mock.
    if (!depth) row.child(h_flex().w(14).flex_none().child(programIcon(node.program, t)));
    else if (!hasChildren) row.child(svg(ICONS + (node.kind === 'shell' ? 'terminal.svg' : 'layers.svg')).size(12).flex_none().text_color(t.dim));
    row.child(v_flex().flex_1().min_w(0).justify_center().gap(1)
      .child(div().w_full().truncate().text_size(13).font_medium().text_color(on ? t.accent : node.status === 'idle' ? t.muted : t.foreground).child(label))
      .when(Boolean(meta), el => el.child(div().w_full().truncate().text_size(12).text_color(t.muted).child(meta))));
    if (hasChildren && !depth) row.child(h_flex().h(16).min_w(16).px(4).flex_none().items_center().justify_center().rounded(4)
      .border(1).border_color(t.border).text_size(11).text_color(t.muted).tooltip(`${countNodes(node.children)} helpers`).child(String(countNodes(node.children))));
    row.child(mark(t, node.status));
    return [row, ...(folded ? [] : node.children.flatMap(child => this.row(child, depth + 1, internal ? parent : node, t)))];
  }
  render(cx) {
    if (this.details) return this.details.render(cx);
    const t = theme();
    const all = assemble(agents(), terminals(), this.discovered);
    const bySpace = shared('agents.sort') === 'grouped';
    const order = [...all].sort((a, b) => Number(Boolean(b.agent?.pinned)) - Number(Boolean(a.agent?.pinned)) || (bySpace ? 0 : urgency(b) - urgency(a)));
    setAgentOrder(order.map(node => node.address));
    const roots = this.activeOnly ? order.filter(node => urgency(node) > 1) : order;
    const rail = narrow();
    const groups = [];
    for (const node of roots) {
      const priority = Math.max(1, urgency(node));
      const pinned = node.agent?.pinned;
      const key = pinned ? 'pinned' : bySpace ? node.agent?.space : String(priority);
      let group = groups.find(g => g.key === key);
      if (!group) { group = { key, label: pinned ? 'Pinned' : bySpace ? node.agent?.space_name : sections[priority][0], status: bySpace || pinned ? 'idle' : sections[priority][1], nodes: [] }; groups.push(group); }
      group.nodes.push(node);
    }
    const rows = rail ? roots.map((node, index) => h_flex().id(`rail-${node.id}`).h(28).px(8).gap(4).items_center().justify_center().cursor_pointer()
      .tooltip(titleFor(node)).on_click(() => run('pane.focus', { terminal: node.address }))
      .child(div().text_size(12).text_color(t.muted).child(String(index + 1))).child(mark(t, node.status)))
      : groups.flatMap(group => [
        h_flex().id(`group-${group.key}`).h(30).px(8).pt(8).gap(6).flex_none().items_center().text_size(11.5).font_medium()
          .text_color(t[group.status] ?? t.dim).cursor_pointer().on_click((_e, cx) => this.toggle(`group:${group.key}`, cx))
          .child(div().truncate().child(group.label)).child(String(group.nodes.length))
          .when(this.folds[`group:${group.key}`] === true, el => el.child(svg(ICONS + 'chevron-right.svg').size(11))),
        ...(this.folds[`group:${group.key}`] === true && group.status !== 'blocked' ? [] : group.nodes.flatMap(node => this.row(node, 0, node, t)))
      ]);
    return v_flex().size_full().min_h(0).bg(t.chrome).border_t(1).border_color(t.border)
      .when(!rail, el => el.child(h_flex().h(40).px(16).pt(6).gap(6).flex_none().items_center()
        .child(div().text_size(12).font_medium().text_color(t.muted).child('Agents'))
        .child(div().flex_1().text_size(11).text_color(t.dim).child(`${all.length} · ${countNodes(all) - all.length} helpers`))
        .child(this.control(t, 'tree-sort', svg(ICONS + (bySpace ? 'layers.svg' : 'clock.svg')).size(13), () => setShared('agents.sort', bySpace ? 'priority' : 'grouped')).tooltip(bySpace ? 'Sort by priority' : 'Group by space'))))
      .when(!rail, el => el.child(h_flex().px(10).pb(6).gap(4).flex_none().items_center()
        .child(this.control(t, 'tree-active', h_flex().gap(4).items_center().when(this.activeOnly, el => el.child(svg(ICONS + 'check.svg').size(11))).child('Active only'), cx => { this.activeOnly = !this.activeOnly; localStorage.setItem('activeOnly', JSON.stringify(this.activeOnly)); cx.notify(); }, this.activeOnly))
        .child(div().flex_1())
        .child(this.control(t, 'tree-fold', roots.some(node => node.children.length && !this.folds[node.id]) ? 'Collapse all' : 'Expand all', cx => {
          const fold = roots.some(node => node.children.length && !this.folds[node.id]);
          const visit = node => { this.folds[node.id] = fold; node.children.forEach(visit); };
          roots.forEach(visit); for (const key of Object.keys(this.folds)) if (key.startsWith('group:')) this.folds[key] = false;
          localStorage.setItem('folds', JSON.stringify(this.folds)); cx.notify();
        }))))
      .when(Boolean(this.error) && !rail, el => el.child(this.control(t, 'metadata-retry', 'Metadata unavailable · Retry', cx => this.refresh(cx)).tooltip(this.error)))
      .child(v_flex().id('agent-tree-list').flex_1().min_h(0).px(rail ? 0 : 8).overflow_y_scrollbar().mode('always')
        .children(rows).when(!roots.length && !rail, el => el.child(div().p(8).text_size(12).text_color(t.muted).child(this.activeOnly ? 'No active agents' : 'No agents reporting status'))));
  }
}
