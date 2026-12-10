import { div, svg } from 'gpui-kit';
import { h_flex, v_flex, TextView, ScrollHandle, Editor, EditorState } from 'gpui-base';
import { terminals, agents, theme, window, exec, appHome, checking, run, closeOverlay } from 'herdr';
import { metadataLabel } from './tree.js';
import { followState, pauseFollow, receiveOutput, resumeFollow, canJump } from './follow.js';

// Internal helpers share a terminal. Show their own saved output in a separate view.
export class HelperDetails {
  init(props, cx) {
    this.props = props;
    this.scroll = ScrollHandle.new();
    this.follow = followState();
    this.jumpPending = false;
    this.output = null;
    this.error = null;
    this.busy = false;
    if (checking()) return;
    this.refresh(cx);
    cx.timer.every(3000, cx => { if (window()?.visible) this.refresh(cx); });
  }
  refresh(cx) {
    if (checking() || this.busy) return;
    const terminal = terminals().find(t => t.address === this.props.address);
    if (!terminal || terminal.address.includes('/')) {
      this.error = 'This helper is no longer available on this machine.';
      cx.notify(); return;
    }
    this.busy = true;
    const input = { address: terminal.address, argv: terminal.argv, cwd: terminal.cwd, foreground: terminal.foreground, records: terminal.records };
    cx.spawn(async cx => {
      try {
        const result = await exec('python3', [appHome() + '/mods/agent-tree/details.py', JSON.stringify(input), this.props.recordId, this.props.source ?? 'claude'], { timeout: 10000 });
        if (result.code !== 0) throw new Error('Could not read helper output.');
        const output = JSON.parse(result.stdout);
        if (!output || typeof output !== 'object') throw new Error('Invalid helper output.');
        if (receiveOutput(this.follow, this.output, output)) {
          this.prepareCode(output);
          this.output = output;
          if (output.text) this.scheduleJump(cx);
        }
        this.error = output.error ?? null;
      } catch (error) { this.error = error instanceof Error ? error.message : 'Could not read helper output.'; }
      finally { this.busy = false; cx.notify(); }
    });
  }
  scheduleJump(cx) {
    const revision = this.follow.revision;
    cx.timer.after(100, cx => {
      if (!canJump(this.follow, revision)) return;
      this.jumpPending = true; cx.notify();
    });
  }
  pause(cx) {
    if (!this.follow.following && !this.jumpPending) return;
    pauseFollow(this.follow);
    this.jumpPending = false;
    cx.notify();
  }
  latest(cx) {
    const pending = resumeFollow(this.follow);
    if (pending) { this.prepareCode(pending); this.output = pending; }
    this.scheduleJump(cx);
    cx.notify();
  }
  button(t, id, label, action) {
    return h_flex().id(id).h(28).px(8).rounded(5).items_center().cursor_pointer().text_size(12).text_color(t.muted)
      .hover(s => s.bg(t.hover).text_color(t.foreground)).on_click((_e, cx) => { cx.stop_propagation(); action(cx); }).child(label);
  }
  close() {
    this.scroll.release();
    for (const cached of this.codeStates?.values() ?? []) cached.state.release();
  }
  prepareCode(output) {
    this.codeStates ??= new Map();
    const t = theme();
    const blocks = Array.isArray(output?.blocks) ? output.blocks : [];
    const colors = { keyword: t.ansi5, string: t.ansi2, comment: t.dim, function: t.ansi4, type: t.ansi6, number: t.ansi3, constant: t.ansi3, boolean: t.ansi3, variable: t.foreground, operator: t.ansi6, punctuation: t.muted };
    for (const [index, cached] of this.codeStates) {
      if (!blocks[index]?.language) { cached.state.release(); this.codeStates.delete(index); }
    }
    blocks.forEach((item, index) => {
      if (!item.language || typeof item.text !== 'string') return;
      const signature = JSON.stringify([item.language, colors]);
      let cached = this.codeStates.get(index);
      if (!cached || cached.signature !== signature) {
        cached?.state.release();
        cached = { signature, state: EditorState.new({ language: item.language, value: item.text, font_size: 12, line_numbers: false, folding: false, readonly: true, soft_wrap: true, syntax: colors }) };
        this.codeStates.set(index, cached);
      } else if (cached.state.value() !== item.text) cached.state.set_value(item.text);
    });
  }
  codeView(item, index) {
    return Editor.new(this.codeStates.get(index).state).w_full().h(Math.min(320, Math.max(64, item.text.split('\n').length * 18 + 24)));
  }
  outputBlock(item, index, t) {
    const code = item.kind === 'output' || item.kind === 'error';
    const fence = '`'.repeat(Math.max(3, ...[...item.text.matchAll(/`+/g)].map(match => match[0].length + 1)));
    return v_flex().w_full().min_w(0).gap(6).pb(16).flex_none()
      .child(h_flex().gap(6).items_center().text_size(11.5).font_medium().text_color(item.kind === 'error' ? t.blocked : item.kind === 'tool' ? t.working : item.label === 'Assistant' || item.kind === 'markdown' ? t.accent : t.muted)
        .child(div().child(item.label)))
      .when(Boolean(item.text) && code && Boolean(item.language), el => el.child(this.codeView(item, index, t)))
      .when(Boolean(item.text) && !(code && item.language), el => el.child(TextView.markdown(`helper-block-${index}`, code ? `${fence}${item.language ?? ''}\n${item.text}\n${fence}` : item.text)
        .text_size(code ? 12 : 13).raw_html(false).selectable(true).scrollable(false)));
  }
  render(cx) {
    const t = theme();
    const terminal = terminals().find(item => item.address === this.props.address);
    const native = terminal?.records?.[this.props.recordId];
    const status = native?.state ?? (this.props.source === 'codex' ? this.props.status : null);
    const label = metadataLabel(this.props);
    const body = typeof this.output?.text === 'string' ? this.output.text : '';
    const blocks = Array.isArray(this.output?.blocks)
      ? this.output.blocks.filter(item => item && typeof item.label === 'string' && typeof item.text === 'string')
      : body ? [{ label: 'Shell output', text: body, kind: 'output' }] : [];
    // A final direct child gives ScrollHandle an exact bottom target after layout.
    if (this.jumpPending && blocks.length) { this.scroll.scroll_to_item(blocks.length); this.jumpPending = false; }
    return v_flex().w_full().h(580).min_h(0).bg(t.surface).text_color(t.foreground).rounded(10)
      .child(v_flex().p(16).gap(6).flex_none().border_b(1).border_color(t.border)
        .child(h_flex().gap(8).items_center().child(div().flex_1().min_w(0).truncate().font_semibold().text_size(15).child(this.props.title))
          .child(this.button(t, 'helper-close', svg('mods/workspace-chrome/x.svg').size(14), () => closeOverlay(this.props.overlay))))
        .child(h_flex().gap(8).items_center().text_size(12).text_color(t.muted)
          .when(Boolean(label), el => el.child(label))
          .child(div().text_color(t[status] ?? t.dim).child(status === 'working' ? 'Working' : status === 'blocked' ? 'Needs you' : status === 'done' ? 'Done' : status === 'idle' ? 'Idle' : 'Status not reported'))))
      .child(v_flex().id('helper-output-scroll').flex_1().min_h(0).p(16).overflow_y_scrollbar().track_scroll(this.scroll)
        .on_scroll_wheel((_event, cx) => this.pause(cx))
        .on_mouse_down('left', (_event, cx) => { this.pause(cx); cx.stop_propagation(); })
        .children(blocks.map((item, index) => this.outputBlock(item, index, t)))
        .child(div().h(1).flex_none())
        .when(!body, el => el.child(div().p(8).text_size(13).text_color(t.muted).child(this.error || (this.output ? 'No output yet' : 'Loading helper output…')))))
      .child(h_flex().h(44).px(12).gap(8).items_center().flex_none().border_t(1).border_color(t.border)
        .child(this.button(t, 'helper-parent', 'Open parent session', () => { run(agents().some(a => a.address === this.props.address) ? 'pane.focus' : 'terminal.peek', { terminal: this.props.address }); closeOverlay(this.props.overlay); }))
        .child(div().flex_1())
        .child(this.button(t, 'helper-latest', this.follow.pending ? 'New output · Jump to latest' : 'Jump to latest', cx => this.latest(cx)))
        .when(Boolean(this.output?.truncated), el => el.child(div().text_size(11).text_color(t.dim).child('Latest output')))
        .child(this.button(t, 'helper-refresh', 'Refresh', cx => { this.latest(cx); this.refresh(cx); })));
  }
}
