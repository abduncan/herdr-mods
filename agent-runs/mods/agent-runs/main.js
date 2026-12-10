// A floating window: one agent's sub-agents and workflows, and the model each runs on.
import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { agents, checking, closeOverlay, exec, focused, hc, props, theme } from "herdr";
import { RUNS_PY } from "./runs-helper.js";

const MODEL_COLORS = { fable: "#c58af9", opus: "#e8a15a", sonnet: "#6cb6ff", haiku: "#7fc98f" };

function modelOf(id) {
  const m = /claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?!\d)/.exec(id ?? "");
  if (!m) return { name: id ? id.split("/").pop().slice(0, 18) : "?", family: null };
  const family = m[1];
  return { name: `${family[0].toUpperCase()}${family.slice(1)} ${m[2]}${m[3] ? `.${m[3]}` : ""}`, family };
}

function span(seconds) {
  const m = Math.floor(Math.max(0, seconds) / 60);
  if (m < 1) return "<1m";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`;
}

export default class AgentRuns extends View {
  init(_props, cx) {
    this.address = props()?.agent ?? focused()?.agent ?? null;
    this.data = null;
    this.error = null;
    this.open = new Map();
    this.busy = false;
    if (checking()) return;
    cx.timer.every(4000, (cx) => this.refresh(cx));
    this.refresh(cx);
  }

  refresh(cx) {
    if (this.busy || !this.address) return;
    this.busy = true;
    cx.spawn(async (cx) => {
      try {
        const got = await hc(["get", this.address, "--json"]);
        const pid = got.code === 0 ? JSON.parse(got.stdout).foreground?.pid : null;
        if (!pid) throw new Error("Claude isn't running in this terminal.");
        this.source ??= RUNS_PY;
        const machine = this.address.includes("/") ? this.address.split("/")[0] : null;
        const out = await exec("python3", ["-c", this.source, String(pid)], { on: machine, timeout: 20000 });
        if (out.code !== 0) throw new Error(out.stderr.trim().split("\n").pop() || "Couldn't read the session.");
        const data = JSON.parse(out.stdout);
        this.error = data.error ?? null;
        this.data = data.error ? null : data;
      } catch (e) {
        this.error = String(e?.message ?? e);
      } finally {
        this.busy = false;
        cx.notify();
      }
    });
  }

  chip(t, id) {
    const m = modelOf(id);
    const color = MODEL_COLORS[m.family] ?? t.muted;
    return div().flex_none().px(6).h(18).rounded(5).flex().items_center().text_size(10.5).font_semibold()
      .bg(color + "22").text_color(color).child(m.name);
  }

  mark(t, state) {
    const slot = h_flex().w(14).flex_none().items_center().justify_center();
    if (state === "running") return slot.child(svg("mods/workspace-chrome/spinner.svg").size(12).text_color(t.working).spin(900));
    const dot = div().size(7).rounded_full();
    if (state === "done") return slot.child(dot.bg(t.done));
    if (state === "failed") return slot.child(dot.bg(t.blocked));
    return slot.child(dot.border(1.5).border_color(t.dim));
  }

  agentRow(t, a, now) {
    const running = a.state === "running";
    const detail = running ? [a.type, a.tool].filter(Boolean).join(" · ") : a.type;
    return h_flex().h(36).flex_none().px(8).gap(8).items_center().rounded(7).hover((s) => s.bg(t.hover))
      .child(this.mark(t, a.state))
      .child(v_flex().flex_1().min_w(0)
        .child(div().truncate().text_size(12.5).text_color(running ? t.foreground : t.muted).child(a.label))
        .child(div().truncate().text_size(10.5).text_color(t.dim).child([a.phase, detail].filter(Boolean).join(" · "))))
      .child(this.chip(t, a.model))
      .child(div().w(30).flex_none().text_size(11).text_color(t.dim).child(span((running ? now : a.last) - a.start)));
  }

  group(t, g, i, now) {
    const running = g.agents.filter((a) => a.state === "running").length;
    const failed = g.agents.filter((a) => a.state === "failed").length;
    // Running groups start open, and so does the newest one.
    const open = this.open.get(g.id) ?? (running > 0 || i === 0);
    const mix = new Map();
    for (const a of g.agents) {
      const name = modelOf(a.model).name;
      mix.set(name, (mix.get(name) ?? 0) + 1);
    }
    const summary = [
      running ? `${running} running` : null,
      failed ? `${failed} failed` : null,
      `${g.total} total`,
    ].filter(Boolean).join(" · ");
    const header = v_flex().id(`group-${g.id}`).flex_none().px(8).py(5).gap(2).rounded(7).cursor_pointer()
      .hover((s) => s.bg(t.hover))
      .on_click((_e, cx) => { this.open.set(g.id, !open); cx.notify(); })
      .child(h_flex().gap(6).items_center()
        .child(svg(`mods/workspace-chrome/chevron-${open ? "down" : "right"}.svg`).size(12).flex_none().text_color(t.dim))
        .child(div().flex_1().min_w(0).truncate().text_size(12.5).font_semibold().text_color(t.foreground).child(g.name))
        .child(div().flex_none().text_size(11).text_color(running ? t.working : t.dim).child(summary)))
      .child(div().pl(18).truncate().text_size(11).text_color(t.dim)
        .child([...mix].map(([name, n]) => `${n}× ${name}`).join("   ")));
    // Running first inside a group, then in start order.
    const rows = open ? [...g.agents].sort((x, y) => (y.state === "running") - (x.state === "running")) : [];
    const more = open && g.total > g.agents.length
      ? [h_flex().id(`more-${g.id}`).h(24).flex_none().px(8).text_size(11).text_color(t.dim).items_center()
          .child(`Showing ${g.agents.length} of ${g.total}`)]
      : [];
    return [header, ...rows.map((a) => this.agentRow(t, a, now)), ...more];
  }

  render() {
    const t = theme();
    const agent = agents().find((a) => a.address === this.address);
    const machine = this.address?.includes("/") ? this.address.split("/")[0] : null;
    const title = props()?.title ? props().title : agent ? [agent.space_name, agent.tab_name].filter(Boolean).join(" · ") : this.address ?? "No agent";
    const data = this.data;
    const note = this.error ?? (!this.address ? "Focus an agent first." : !data ? "Reading…" : data.groups.length === 0 ? "No sub-agents or workflows in this session yet." : null);
    return v_flex().size_full().min_h(0).bg(t.popover).text_size(13)
      .child(h_flex().flex_none().h(40).px(12).gap(8).items_center().border_b(1).border_color(t.border)
        .child(div().flex_1().min_w(0).truncate().font_semibold().text_color(t.foreground).child(title))
        .when(Boolean(machine), (el) => el.child(div().flex_none().text_size(10.5).text_color(t.dim).child(machine)))
        .when(Boolean(data?.model), (el) => el.child(this.chip(t, data.model)))
        .child(div().id("runs-close").flex_none().px(6).rounded(5).cursor_pointer().text_color(t.dim)
          .hover((s) => s.bg(t.hover).text_color(t.foreground))
          .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
          .on_click(() => closeOverlay(props().overlay)).child("✕")))
      .when(Boolean(note), (el) => el.child(div().p(12).text_size(12).text_color(t.dim).child(note)))
      .child(v_flex().id("runs-list").flex_1().min_h(0).p(6).gap(1).overflow_y_scrollbar().mode("hover")
        .children(data ? [
          ...data.groups.flatMap((g, i) => this.group(t, g, i, data.now)),
          ...(data.groupsTotal > data.groups.length
            ? [h_flex().h(24).flex_none().px(8).text_size(11).text_color(t.dim).items_center()
                .child(`${data.groupsTotal - data.groups.length} older runs not shown`)]
            : []),
        ] : []));
  }
}
