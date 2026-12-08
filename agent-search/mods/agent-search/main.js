// Search spaces by name, and every open agent: its name, space and tab, and what was
// said in it (your messages and Claude's, from the Claude Code session; the screen for
// other agents). Type to search, ↑/↓ and Enter to go there, Esc to leave.
import { View, div, image, svg } from "gpui-kit";
import { v_flex, h_flex, InputState, Input, ScrollHandle } from "gpui-base";
import { agents, appHome, checking, closeOverlay, exec, hc, keys, layoutOptions, props, readTextFile, run, shared, spaces, theme, window } from "herdr";

const rank = { blocked: 4, done: 3, working: 2, idle: 1 };
const NAME_LIMIT = 8;
const SPACE_LIMIT = 6;
const SCREEN_LINES = 2000;
// Same title rules as the sidebar's Agents list.
const clean = s => (s ?? "").replace(/^(?:\[ [!.] \] |[✋⏳]️?(?=\s)|(?!(?:\p{Emoji}️|[#*]⃣))[^\p{L}\p{N}\p{Ps}\p{Pi}\p{Emoji_Presentation}])+/u, "").trim();
const machineOf = address => address.includes("/") ? address.split("/")[0] : null;
const isClaude = a => a.program?.key === "claude" || a.app === "claude";

function titleOf(a) {
  const title = clean(a.title);
  return title && title !== a.address ? title : a.pane_name || a.program?.name || a.address;
}
function placeOf(a) {
  const tab = /^\d+$/.test(a.tab_name ?? "") ? `tab ${a.tab_name}` : a.tab_name;
  return [a.space_name, tab, machineOf(a.address)].filter(Boolean).join(" · ");
}
function ago(ts) {
  const ms = Date.now() - (typeof ts === "number" ? ts : Date.parse(ts));
  if (!Number.isFinite(ms)) return "";
  const m = Math.floor(ms / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`;
}
function formatKey(spec) {
  if (!spec) return null;
  const names = { cmd: "⌘", shift: "⇧", alt: "⌥", ctrl: "⌃" };
  const parts = spec.split("-");
  const key = parts.pop();
  return parts.map(p => names[p] ?? p).join("") + key.toUpperCase();
}

function mark(t, status) {
  const slot = h_flex().w(14).flex_none().items_center().justify_center();
  if (status === "working") return slot.child(svg("mods/workspace-chrome/spinner.svg").size(12).text_color(t.working).spin(900));
  const dot = div().size(7).rounded_full();
  if (status === "blocked") return slot.child(dot.bg(t.blocked));
  if (status === "done") return slot.child(dot.bg(t.done));
  return slot.child(dot.border(1.5).border_color(t.idle ?? t.dim));
}

// The space's mark as the sidebar draws it: its leading emoji, else its color
// (a lettered square when the layout shows letters).
const EMOJI = /^(?:[#*0-9]\uFE0F?\u20E3|\p{Regional_Indicator}{2}|(?:\p{Emoji_Presentation}|(?=[\u{1F000}-\u{1FFFF}])\p{Extended_Pictographic}|\p{Extended_Pictographic}(?=\uFE0F)|\p{Emoji_Modifier_Base}(?=\p{Emoji_Modifier}))\uFE0F?[\p{Emoji_Modifier}\u{E0020}-\u{E007F}]*(?:\u200D\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?)*)(?![\p{Grapheme_Extend}\p{Emoji_Modifier}\u200D])/u;
const STRONG = { ansi6: "#1b8a7e", ansi3: "#c8653a", ansi4: "#3f74d9", ansi5: "#7461e0", ansi2: "#2f8f55", ansi1: "#c24f84" };
function spaceMark(t, w) {
  const color = shared("space.colors")?.[w.id] ?? "ansi6";
  const hex = typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color) ? color : null;
  const slot = h_flex().w(14).flex_none().items_center().justify_center();
  const emoji = EMOJI.exec(w.name)?.[0];
  if (layoutOptions().space_marks === "letter") {
    return slot.child(h_flex().size(16).rounded(4).items_center().justify_center().bg(hex ?? STRONG[color] ?? STRONG.ansi6)
      .text_size(9.5).font_bold().text_color("#ffffff").child(emoji ?? ([...w.name][0]?.toUpperCase() ?? "?")));
  }
  if (emoji) return slot.child(div().text_size(13).child(emoji));
  return slot.child(div().size(9).rounded(3).bg(hex ?? t[color] ?? t.ansi6));
}
function spaceName(w) {
  const emoji = EMOJI.exec(w.name)?.[0];
  return emoji ? w.name.slice(emoji.length).trimStart() || w.name : w.name;
}

function appIcon(program, t) {
  if (!program?.icon) return null;
  return program.tint ? svg(program.icon).size(14).flex_none().text_color(t.muted) : image(program.icon).size(14).flex_none();
}

// The first match of a term in a screen's text, as a snippet.
function screenHits(text, terms) {
  const lines = text.split("\n").map(l => l.trim()).filter(Boolean);
  const hits = [];
  let count = 0;
  for (let i = lines.length - 1; i >= 0; i--) {
    const low = lines[i].toLowerCase();
    if (!terms.every(term => low.includes(term))) continue;
    count++;
    if (hits.length >= 3) continue;
    const at = low.indexOf(terms[0]);
    const start = Math.max(0, at - 36);
    hits.push({ ts: null, role: "screen", before: (start ? "…" : "") + lines[i].slice(start, at),
      match: lines[i].slice(at, at + terms[0].length), after: lines[i].slice(at + terms[0].length, at + 260) });
  }
  return count ? { count, hits } : null;
}

export default class AgentSearch extends View {
  init(_props, cx) {
    this.query = "";
    this.at = 0;
    this.found = {};      // address -> { count, hits } for the last search
    this.searched = null; // the query those results are for
    this.pids = null;     // address -> Claude Code process id (null until looked up)
    this.indexed = false; // the first pass over the transcripts has finished
    this.busy = false;
    this.again = false;
    this.error = null;
    this.typed = 0;
    this.scroll = ScrollHandle.new();
    this.handle = cx.focus_handle();
    this.input = InputState.new({ placeholder: "Search spaces, agents and what was said…" });
    this.input.on("change", (_e, cx) => {
      this.query = this.input.value();
      this.at = 0;
      this.scroll.scroll_to_item(0);
      const mine = ++this.typed;
      cx.timer.after(160, cx => { if (mine === this.typed) this.search(cx); });
      cx.notify();
    });
    this.input.on("submit", () => this.go(this.picks()[this.at]));
    this.input.focus();
    cx.timer.after(600, () => this.input.focus());
    const preset = props()?.query;
    if (typeof preset === "string" && preset) { this.input.set_value(preset); this.query = preset; }
    if (checking()) return;
    // Look up each Claude agent's process and build the index while you type.
    cx.spawn(async cx => {
      try {
        this.source = await readTextFile(`${appHome()}/mods/agent-search/search.py`);
        await this.lookup();
      } catch (e) {
        this.error = String(e?.message ?? e);
      }
      cx.notify();
      this.search(cx);
    });
  }

  async lookup() {
    const pids = {};
    await Promise.all(agents().filter(isClaude).map(async a => {
      try {
        const got = await hc(["get", a.address, "--json"]);
        pids[a.address] = got.code === 0 ? JSON.parse(got.stdout).foreground?.pid ?? null : null;
      } catch { pids[a.address] = null; }
    }));
    this.pids = pids;
  }

  // One search at a time: typing during one runs the latest query once it ends.
  search(cx) {
    if (!this.pids || !this.source) return;
    if (this.busy) { this.again = true; return; }
    this.busy = true;
    const query = this.query.trim();
    cx.spawn(async cx => {
      try {
        this.found = await this.find(query);
        this.searched = query;
        this.indexed = true;
        this.error = null;
      } catch (e) {
        this.error = String(e?.message ?? e);
      } finally {
        this.busy = false;
        cx.notify();
        if (this.again) { this.again = false; if (this.query.trim() !== query) this.search(cx); }
      }
    });
  }

  async find(query) {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const found = {};
    const byMachine = new Map();
    for (const [address, pid] of Object.entries(this.pids)) {
      if (!pid) continue;
      const m = machineOf(address);
      if (!byMachine.has(m)) byMachine.set(m, []);
      byMachine.get(m).push([address, pid]);
    }
    const runs = [...byMachine].map(async ([machine, list]) => {
      const out = await exec("python3", ["-I", "-c", this.source, query, list.map(([, pid]) => pid).join(",")],
        { on: machine, timeout: 120000 });
      if (out.code !== 0) throw new Error(out.stderr.trim().split("\n").pop() || "The search helper failed.");
      const data = JSON.parse(out.stdout).agents ?? {};
      for (const [address, pid] of list) if (data[pid]?.count) found[address] = data[pid];
    });
    // Agents without a Claude Code session: search what their screen holds.
    const screens = terms.length ? agents().filter(a => !this.pids[a.address]).map(async a => {
      const r = await hc(["read", a.address, "--lines", String(SCREEN_LINES)]);
      const hit = r.code === 0 ? screenHits(r.stdout, terms) : null;
      if (hit) found[a.address] = hit;
    }) : [];
    const done = await Promise.allSettled([...runs, ...screens]);
    const failed = done.find(d => d.status === "rejected");
    if (failed && !Object.keys(found).length && runs.length) throw failed.reason;
    return found;
  }

  close() {
    closeOverlay(props()?.overlay);
  }

  go(row) {
    if (!row) return;
    this.close();
    if (row.kind === "palette") run("app.palette");
    else if (row.kind === "space") run("space.select", { id: row.space.id });
    else if (row.agent) run("pane.focus", { pane: row.agent.pane });
  }

  // Every row in order; `pick` rows take the arrows.
  rows() {
    const list = agents();
    const terms = this.query.toLowerCase().split(/\s+/).filter(Boolean);
    const out = [];
    // Spaces by name, folder, branch or machine; the same as clicking one in the sidebar.
    if (terms.length) {
      const sp = spaces().filter(w => {
        const text = [w.name, w.folder, w.branch, w.machine].join(" ").toLowerCase();
        return terms.every(term => text.includes(term));
      });
      if (sp.length) {
        out.push({ kind: "head", label: "Spaces", note: String(sp.length) });
        for (const w of sp.slice(0, SPACE_LIMIT)) out.push({ kind: "space", pick: true, space: w,
          count: list.filter(a => a.space === w.id).length });
        if (sp.length > SPACE_LIMIT) out.push({ kind: "more", label: `${sp.length - SPACE_LIMIT} more spaces match` });
      }
    }
    const byUrgency = [...list].sort((a, b) => (rank[b.status] ?? 0) - (rank[a.status] ?? 0) || (b.since ?? 0) - (a.since ?? 0));
    const named = terms.length
      ? byUrgency.filter(a => {
        const text = [titleOf(a), a.space_name, a.tab_name, a.pane_name, a.program?.name, a.address].join(" ").toLowerCase();
        return terms.every(term => text.includes(term));
      })
      : byUrgency;
    if (named.length) {
      out.push({ kind: "head", label: terms.length ? "Agents" : "All agents", note: String(named.length) });
      for (const a of named.slice(0, terms.length ? NAME_LIMIT : 50)) out.push({ kind: "agent", pick: true, agent: a });
      if (terms.length && named.length > NAME_LIMIT) out.push({ kind: "more", label: `${named.length - NAME_LIMIT} more agents match` });
    }
    if (terms.length) {
      const current = this.searched === this.query.trim();
      const hits = list.filter(a => this.found[a.address]).map(a => ({ a, f: this.found[a.address] }));
      const newest = f => Math.max(...f.hits.map(h => h.ts ? Date.parse(h.ts) : 0));
      hits.sort((x, y) => newest(y.f) - newest(x.f));
      const total = hits.reduce((n, h) => n + h.f.count, 0);
      out.push({ kind: "head", label: "Conversations", note: !this.indexed ? "Indexing…" : !current ? "Searching…" :
        total ? `${total} ${total === 1 ? "message" : "messages"} in ${hits.length} ${hits.length === 1 ? "agent" : "agents"}` : "" });
      if (this.error) out.push({ kind: "note", label: this.error, error: true });
      else if (current && !hits.length) out.push({ kind: "note", label: `Nothing said in an open agent matches "${this.query.trim()}".` });
      for (const { a, f } of current ? hits : []) {
        out.push({ kind: "source", agent: a, count: f.count });
        for (const h of f.hits) out.push({ kind: "hit", pick: true, agent: a, hit: h });
      }
    }
    out.push({ kind: "palette", pick: true });
    return out;
  }

  picks(rows = this.rows()) {
    return rows.filter(r => r.pick);
  }

  head(t, r) {
    return h_flex().h(28).px(12).pt(6).items_end().justify_between().text_size(11).font_medium().text_color(t.dim)
      .child(r.label).child(div().font_normal().child(r.note ?? ""));
  }

  agentRow(t, r, on, i) {
    const a = r.agent;
    return h_flex().id(`as-agent-${a.address}`).h(32).mx(4).px(8).gap(9).rounded(7).flex_none().items_center().cursor_pointer()
      .when(on, el => el.bg(t.selected)).hover(s => s.bg(t.hover))
      .on_click(() => this.go(r)).on_hover((over, cx) => { if (over && this.at !== i) { this.at = i; cx.notify(); } })
      .child(mark(t, a.status))
      .child(div().flex_initial().min_w(0).truncate().text_color(t.foreground).child(titleOf(a)))
      .child(div().flex_1().min_w(0).truncate().text_size(11.5).text_color(t.dim).child(placeOf(a)))
      .when(a.status === "blocked", el => el.child(div().flex_none().text_size(11).text_color(t.blocked).child("needs you")));
  }

  spaceRow(t, r, on, i) {
    const w = r.space;
    const detail = [r.count ? `${r.count} ${r.count === 1 ? "agent" : "agents"}` : "no agents",
      w.branch && w.branch !== "main" && w.branch !== "master" ? w.branch : null, w.machine].filter(Boolean).join(" · ");
    return h_flex().id(`as-space-${w.id}`).h(32).mx(4).px(8).gap(9).rounded(7).flex_none().items_center().cursor_pointer()
      .when(on, el => el.bg(t.selected)).hover(s => s.bg(t.hover))
      .on_click(() => this.go(r)).on_hover((over, cx) => { if (over && this.at !== i) { this.at = i; cx.notify(); } })
      .child(spaceMark(t, w))
      .child(div().flex_initial().min_w(0).truncate().text_color(t.foreground).child(spaceName(w)))
      .child(div().flex_1().min_w(0).truncate().text_size(11.5).text_color(t.dim).child(detail))
      .when(w.active, el => el.child(div().flex_none().text_size(11).text_color(t.dim).child("shown")))
      .when(w.status === "blocked", el => el.child(div().flex_none().text_size(11).text_color(t.blocked).child("needs you")));
  }

  sourceRow(t, r) {
    const a = r.agent;
    const pic = appIcon(a.program, t);
    return h_flex().id(`as-src-${a.address}`).h(30).mx(4).mt(4).px(8).gap(9).rounded(7).flex_none().items_center().cursor_pointer()
      .hover(s => s.bg(t.hover)).on_click(() => this.go(r))
      .child(mark(t, a.status))
      .child(div().flex_initial().min_w(0).truncate().font_medium().text_color(t.foreground).child(titleOf(a)))
      .child(div().flex_1().min_w(0).truncate().text_size(11.5).text_color(t.dim).child(placeOf(a)))
      .when(Boolean(pic), el => el.child(pic))
      .when(r.count > 3, el => el.child(div().flex_none().text_size(11).text_color(t.dim).child(`${r.count}`)));
  }

  hitRow(t, r, on, i) {
    const h = r.hit;
    const who = { user: "You", assistant: "Claude", task: "Task", shell: "Shell" }[h.role] ?? "Screen";
    return h_flex().id(`as-hit-${r.agent.address}-${i}`).h(28).mx(4).pl(31).pr(8).gap(8).rounded(7).flex_none().items_center()
      .cursor_pointer().text_size(12).when(on, el => el.bg(t.selected)).hover(s => s.bg(t.hover))
      .on_click(() => this.go(r)).on_hover((over, cx) => { if (over && this.at !== i) { this.at = i; cx.notify(); } })
      .child(div().w(42).flex_none().text_size(11).text_color(h.role === "user" ? t.accent : t.dim).child(who))
      .child(h_flex().flex_1().min_w(0).items_center().text_color(t.muted)
        .when(Boolean(h.before), el => el.child(div().flex_none().whitespace_nowrap().child(h.before)))
        .child(div().flex_none().whitespace_nowrap().rounded(3).px(1).bg(t.accent + "40").text_color(t.foreground).child(h.match))
        .child(div().flex_1().min_w(0).truncate().child(h.after)))
      .when(Boolean(h.ts), el => el.child(div().flex_none().text_size(11).text_color(t.dim).child(ago(h.ts))));
  }

  paletteRow(t, r, on, i) {
    const hint = formatKey(keys().find(k => k.section === "global" && k.action === "app.palette")?.keys);
    return h_flex().id("as-palette").h(32).mx(4).mt(6).px(8).gap(9).rounded(7).flex_none().items_center().cursor_pointer()
      .text_color(t.muted).when(on, el => el.bg(t.selected)).hover(s => s.bg(t.hover))
      .on_click(() => this.go(r)).on_hover((over, cx) => { if (over && this.at !== i) { this.at = i; cx.notify(); } })
      .child(h_flex().w(14).flex_none().justify_center().child(svg("mods/workspace-chrome/terminal.svg").size(13)))
      .child(div().flex_1().child("Run a command…"))
      .when(Boolean(hint), el => el.child(div().text_size(11).text_color(t.dim).child(hint)));
  }

  render() {
    const t = theme();
    const rows = this.rows();
    const picks = this.picks(rows);
    this.at = Math.max(0, Math.min(this.at, picks.length - 1));
    const sel = picks[this.at];
    let pickIndex = -1;
    const drawn = rows.map(r => {
      const i = r.pick ? ++pickIndex : -1;
      const on = r === sel;
      switch (r.kind) {
        case "head": return this.head(t, r);
        case "space": return this.spaceRow(t, r, on, i);
        case "agent": return this.agentRow(t, r, on, i);
        case "source": return this.sourceRow(t, r);
        case "hit": return this.hitRow(t, r, on, i);
        case "palette": return this.paletteRow(t, r, on, i);
        case "more": return div().h(24).px(39).flex_none().text_size(11.5).text_color(t.dim).child(r.label);
        default: return div().px(12).py(8).flex_none().text_size(12).text_color(r.error ? t.blocked : t.dim).child(r.label);
      }
    });
    const move = (delta, cx) => {
      this.at = (this.at + delta + picks.length) % picks.length;
      this.scroll.scroll_to_item(rows.indexOf(picks[this.at]));
      cx.notify();
    };
    return v_flex().id("agent-search").track_focus(this.handle).size_full().min_h(0).bg(t.popover).text_size(13)
      .on_key_down((e, cx) => {
        if (e.key === "escape") return this.close();
        if (e.key === "down") move(1, cx);
        else if (e.key === "up") move(-1, cx);
        else return;
        cx.stop_propagation();
      })
      .child(h_flex().flex_none().h(48).px(16).gap(10).items_center().border_b(1).border_color(t.border)
        .child(svg("mods/workspace-chrome/search.svg").size(16).flex_none().text_color(t.dim))
        .child(Input.new(this.input).flex_1().h_full().text_size(14).text_color(t.foreground))
        .when(this.busy && Boolean(this.query.trim()), el => el.child(svg("mods/workspace-chrome/spinner.svg").size(13).flex_none().text_color(t.dim).spin(900)))
        .child(div().id("as-esc").flex_none().px(6).py(2).rounded(5).text_size(11).text_color(t.dim).cursor_pointer()
          .hover(s => s.bg(t.hover).text_color(t.foreground)).on_click(() => this.close()).child("Esc")))
      .child(v_flex().id("as-list").flex_1().min_h(0).pb(6).overflow_y_scrollbar().track_scroll(this.scroll).children(drawn))
      .child(h_flex().flex_none().h(30).px(16).gap(14).items_center().border_t(1).border_color(t.border).text_size(11).text_color(t.dim)
        .child("↑↓ move").child("↵ open").child(div().flex_1())
        .child(this.indexed ? "Searches your messages and Claude's replies" : "Reading conversations…"));
  }
}
