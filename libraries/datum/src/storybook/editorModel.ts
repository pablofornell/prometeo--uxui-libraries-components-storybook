/**
 * A small in-memory model behind `EditorArea` for stories: tabs, split panes, pin / close / reorder / drop, and the tab
 * context menu. In the app this is the tab store (state/tabs.ts, persisted); here it is the minimum that makes the
 * presentational component behave like the real one. Stories only.
 */
import { createSignal } from "solid-js";
import { type PaneTree, leaf, leaves, oppositePane, removeLeaf, splitLeaf } from "../internal/panes";
import type { EditorAreaProps } from "../shell/EditorArea";
import { SAMPLE_TABS } from "../shell/stories-data";
import type { EditorTab } from "../shell/types";
import { showOsd } from "../ui/Osd";
import type { MenuItem } from "../ui/Menu";

export function createEditorModel(initial: EditorTab[] = SAMPLE_TABS, initialTree: PaneTree = leaf("p1")) {
  const first = leaves(initialTree)[0];
  const [tabs, setTabs] = createSignal<EditorTab[]>(initial.map((t) => ({ ...t, pane: t.pane ?? first })));
  const [tree, setTree] = createSignal<PaneTree>(initialTree);
  const [activeIds, setActiveIds] = createSignal<Record<string, string | null>>(
    Object.fromEntries(leaves(initialTree).map((p) => [p, tabs().find((t) => t.pane === p)?.id ?? null])),
  );
  const [focusedPane, setFocusedPane] = createSignal(first);
  const [ratios, setRatios] = createSignal<Record<string, number>>({});
  let seq = 1;

  const paneOf = (id: string) => tabs().find((t) => t.id === id)?.pane ?? first;
  const paneTabs = (pane: string) => tabs().filter((t) => t.pane === pane);

  const activate = (id: string) => {
    const pane = paneOf(id);
    setActiveIds((a) => ({ ...a, [pane]: id }));
    setFocusedPane(pane);
  };

  /** Drops a pane that has no tab left (when split) and keeps every pane's active tab valid. */
  const settle = () => {
    for (const p of leaves(tree())) if (!paneTabs(p).length && leaves(tree()).length > 1) setTree((t) => removeLeaf(t, p) ?? t);
    const live = leaves(tree());
    setActiveIds((a) => Object.fromEntries(live.map((p) => [p, paneTabs(p).some((t) => t.id === a[p]) ? a[p] : (paneTabs(p)[0]?.id ?? null)])));
    if (!live.includes(focusedPane())) setFocusedPane(live[0]);
  };

  const close = (id: string) => {
    const t = tabs().find((x) => x.id === id);
    if (!t || !t.closeable) return;
    const pane = t.pane!;
    const mates = paneTabs(pane);
    const i = mates.findIndex((x) => x.id === id);
    const next = mates[i + 1] ?? mates[i - 1];
    setTabs((l) => l.filter((x) => x.id !== id));
    if (activeIds()[pane] === id) setActiveIds((a) => ({ ...a, [pane]: next?.id ?? null }));
    settle();
  };
  const closeWhere = (keep: (t: EditorTab) => boolean) => {
    setTabs((l) => l.filter((t) => keep(t) || !t.closeable || t.pinned));
    settle();
  };
  const setPinned = (id: string, pinned: boolean) => setTabs((l) => l.map((t) => (t.id === id ? { ...t, pinned } : t)));

  const moveTab = (fromId: string, toId: string) =>
    setTabs((l) => {
      const from = l.findIndex((t) => t.id === fromId);
      const to = l.findIndex((t) => t.id === toId);
      if (from < 0 || to < 0) return l;
      const n = [...l];
      const [m] = n.splice(from, 1);
      n.splice(to, 0, m);
      return n;
    });

  const moveToPane = (id: string, pane: string, beforeId?: string) => {
    setTabs((l) => {
      const t = l.find((x) => x.id === id);
      if (!t) return l;
      const rest = l.filter((x) => x.id !== id);
      const at = beforeId ? rest.findIndex((x) => x.id === beforeId) : -1;
      const moved = { ...t, pane };
      return at < 0 ? [...rest, moved] : [...rest.slice(0, at), moved, ...rest.slice(at)];
    });
    activate(id);
    settle();
  };

  const split = (id: string, dir: "right" | "down") => {
    const from = paneOf(id);
    const pane = "p" + ++seq;
    setTree((t) => splitLeaf(t, from, dir, pane, "s" + seq));
    setActiveIds((a) => ({ ...a, [pane]: null }));
    moveToPane(id, pane);
  };
  const unsplit = () => {
    const [keep, ...others] = leaves(tree());
    setTabs((l) => l.map((t) => ({ ...t, pane: keep })));
    setTree(leaf(keep));
    void others;
    settle();
  };

  const tabMenu = (id: string): MenuItem[] => {
    const t = tabs().find((x) => x.id === id);
    if (!t) return [];
    const mates = paneTabs(t.pane!);
    const at = mates.findIndex((x) => x.id === id);
    const closable = (l: EditorTab[]) => l.some((x) => x.closeable && !x.pinned);
    const isSplit = leaves(tree()).length > 1;
    return [
      { label: "Close", shortcut: "Ctrl+F4", enabled: t.closeable, run: () => close(id) },
      { label: "Close Other Tabs", enabled: closable(mates.filter((x) => x.id !== id)), run: () => closeWhere((x) => x.id === id) },
      { label: "Close All Tabs", run: () => closeWhere(() => false) },
      { label: "Close Tabs to the Left", enabled: closable(mates.slice(0, at)), run: () => closeWhere((x) => x.pane !== t.pane || !mates.slice(0, at).includes(x)) },
      { label: "Close Tabs to the Right", enabled: closable(mates.slice(at + 1)), run: () => closeWhere((x) => x.pane !== t.pane || !mates.slice(at + 1).includes(x)) },
      { type: "separator" },
      { label: "Copy Path/Reference…", run: () => showOsd("Copied " + t.title) },
      { type: "separator" },
      { label: "Split Right", icon: "split-vertically", run: () => split(id, "right") },
      { label: "Split Down", icon: "split-horizontally", run: () => split(id, "down") },
      ...(isSplit
        ? ([
            { label: "Move to Opposite Group", run: () => moveToPane(id, oppositePane(tree(), t.pane!)!) },
            { label: "Unsplit", run: unsplit },
          ] as MenuItem[])
        : []),
      { type: "separator" },
      { label: t.pinned ? "Unpin Tab" : "Pin Tab", run: () => setPinned(id, !t.pinned) },
    ];
  };

  /** Props for `<EditorArea {...model.props()} />` (read in JSX, so they stay reactive). */
  const props = (): EditorAreaProps => ({
    tabs: tabs(),
    tree: tree(),
    activeIds: activeIds(),
    focusedPane: focusedPane(),
    ratios: ratios(),
    tabMenu,
    onActivate: activate,
    onClose: close,
    onUnpin: (id) => setPinned(id, false),
    onMoveTab: moveTab,
    onDropTab: moveToPane,
    onFocusPane: setFocusedPane,
    onSplitRatio: (id, r) => setRatios((m) => ({ ...m, [id]: r })),
  });

  return { tabs, tree, activeIds, focusedPane, activate, close, split, unsplit, setPinned, props };
}
