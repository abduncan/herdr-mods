import { View, div } from "gpui-kit";
import {
  checking,
  exec,
  focused,
  hc,
  machines,
  nextCommand,
  notify,
  panes,
  run,
  spaces,
} from "herdr";
import { closedSince, isClaudePane, pushClosed, reopenPlan, snapshotTabs } from "./logic.js";

const REFRESH_MS = 300000;

export default class ReopenTab extends View {
  init(_props, cx) {
    let parsed = null;
    try {
      parsed = JSON.parse(localStorage.getItem("closed") ?? "null");
    } catch (_) {
      parsed = null;
    }
    this.stack = Array.isArray(parsed) ? parsed : [];
    this.snaps = null;
    this.info = {};
    if (checking()) return;

    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (c === "reopen") await this.reopen(cx);
        cx.notify();
      }
    });

    cx.spawn(async (cx) => {
      for (;;) {
        try {
          if (await this.lookup()) cx.notify();
        } catch (_) {
          // One bad pass must not end the loop.
        }
        this.track();
        await cx.sleep(5000);
      }
    });

    cx.spawn(async (cx) => {
      for (;;) {
        this.track();
        await cx.sleep(1000);
      }
    });
  }

  async lookup() {
    const list = panes();
    const seen = new Set();
    for (const p of list) {
      if (p && p.terminal != null) seen.add(p.terminal);
    }

    let changed = false;
    const store = (address, sessionId, argv, status) => {
      const old = this.info[address];
      if (
        !old ||
        JSON.stringify(old.sessionId) !== JSON.stringify(sessionId) ||
        JSON.stringify(old.argv) !== JSON.stringify(argv)
      ) {
        changed = true;
      }
      this.info[address] = { sessionId, argv, at: Date.now(), status };
    };

    for (const p of list) {
      if (!p || p.terminal == null || !isClaudePane(p)) continue;
      const address = p.terminal;
      const status = p.status ?? null;
      const prev = this.info[address];
      if (prev && prev.status === status && Date.now() - prev.at < REFRESH_MS) continue;

      try {
        const got = await hc(["get", address, "--json"]);
        if (got.code !== 0) throw new Error("hc failed");
        const data = JSON.parse(got.stdout);
        const fg = data.foreground;
        const argv = Array.isArray(fg?.argv) ? fg.argv : null;
        let sessionId = null;
        const pid = fg?.pid;
        if (Number.isInteger(pid) && pid > 0) {
          const out = await exec("sh", [
            "-c",
            'cat "$HOME/.claude/sessions/$1.json"',
            "sh",
            String(pid),
          ]);
          const parsed = JSON.parse(out.stdout);
          if (typeof parsed.sessionId === "string") sessionId = parsed.sessionId;
        }
        store(address, sessionId, argv, status);
      } catch (_) {
        if (prev) {
          // A failed pass must not wipe a good session id.
          store(address, prev.sessionId, prev.argv, status);
        } else {
          store(address, null, null, status);
        }
      }
    }

    for (const address of Object.keys(this.info)) {
      if (!seen.has(address)) delete this.info[address];
    }

    return changed;
  }

  track() {
    try {
      const local = machines().find((m) => m.name === null);
      if (!local || local.layout !== "ready") return;

      const allSpaces = spaces();
      const next = snapshotTabs(allSpaces, panes(), this.info, Date.now());
      const live = new Set();
      for (const s of allSpaces) {
        if (!s || s.machine != null) continue;
        for (const t of s.tabs ?? []) live.add(t.id);
      }
      const closed = closedSince(this.snaps, live);
      if (closed.length > 0) {
        this.stack = pushClosed(this.stack, closed);
        localStorage.setItem("closed", JSON.stringify(this.stack));
      }
      this.snaps = next;
    } catch (_) {
      // Tracking must never break the view or its loops.
    }
  }

  render() {
    return div();
  }

  async reopen(cx) {
    try {
      this.track();
      if (!Array.isArray(this.stack) || this.stack.length === 0) {
        notify({ title: "No closed tabs to reopen", level: "info", timeout: 3000 });
        return;
      }

      const snap = this.stack.pop();
      localStorage.setItem("closed", JSON.stringify(this.stack));

      const plan = reopenPlan(snap, spaces().map((s) => s.id), focused()?.space ?? null);

      const before = new Set();
      for (const s of spaces()) {
        for (const t of s.tabs ?? []) before.add(t.id);
      }

      const args = {};
      if (plan.space != null) args.space = plan.space;
      if (plan.name != null) args.name = plan.name;
      if (plan.first.folder != null) args.folder = plan.first.folder;
      if (plan.first.argv != null) args.argv = plan.first.argv;
      run("tab.new", args);

      if (plan.rest.length > 0 || plan.index != null) {
        let newTab = null;
        for (let i = 0; i < 60 && newTab == null; i++) {
          await cx.sleep(50);
          for (const s of spaces()) {
            for (const t of s.tabs ?? []) {
              if (!before.has(t.id)) {
                newTab = t.id;
                break;
              }
            }
            if (newTab != null) break;
          }
        }

        if (newTab != null) {
          for (const entry of plan.rest) {
            const split = { place: "right" };
            if (entry.argv != null) split.argv = entry.argv;
            if (entry.folder != null) split.folder = entry.folder;
            run("terminal.open", split);
          }

          if (plan.index != null) {
            const tab = spaces()
              .flatMap((s) => s.tabs ?? [])
              .find((t) => t.id === newTab);
            if (tab && typeof tab.index === "number" && tab.index > plan.index) {
              run("tab.move", { id: newTab, index: plan.index });
            }
          }
        }
      }
    } catch (e) {
      notify({ title: "Could not reopen the tab", body: String(e), level: "error" });
    }
  }
}
