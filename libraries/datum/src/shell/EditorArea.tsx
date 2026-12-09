import { type JSX, Show, createEffect, createSignal, on, onCleanup } from "solid-js";
import { render } from "solid-js/web";
import { type PaneTree, leaves } from "../internal/panes";
import { ActionButton } from "../ui/ActionButton";
import { type MenuItem, openMenu } from "../ui/Menu";
import { Splitter } from "../ui/Splitter";
import { Tabs } from "../ui/Tabs";
import { EditorEmptyPlaceholder, EditorViewPlaceholder } from "./Placeholders";
import type { EditorTab } from "./types";

export interface EditorAreaProps {
  /** Every open tab; `tab.pane` says which pane it lives in (default: the first pane). */
  tabs: EditorTab[];
  /** The split layout, see `internal/panes`: `leaf("p1")` for a single pane. */
  tree: PaneTree;
  /** Active tab of each pane. */
  activeIds?: Record<string, string | null | undefined>;
  /** The pane with the focus: its active tab is "active" for the view. Default: the first pane. */
  focusedPane?: string;
  /** Split ratio (0..1, the share of the first child) per split id. Default 0.5. */
  ratios?: Record<string, number>;
  /** Content of a tab. Called once per tab; `active` is reactive. Default: a placeholder naming the tab. */
  renderView?: (tab: EditorTab, active: () => boolean) => JSX.Element;
  /** Shown in an empty pane. */
  empty?: JSX.Element;
  /** Right-click menu of a tab. */
  tabMenu?: (id: string) => MenuItem[];
  /** Items before the tab list in the "Tabs Actions" (⋮) menu. Default: "Close Other Tabs" and "Close All Tabs", which call `onClose` for each tab (the active one stays for "others"). */
  tabsActions?: MenuItem[];
  onActivate?: (id: string) => void;
  onClose?: (id: string) => unknown;
  onUnpin?: (id: string) => void;
  /** Drag & drop reordering inside a pane: ids of the dragged tab and of the tab it was dropped on. */
  onMoveTab?: (fromId: string, toId: string) => void;
  /** A tab from another pane was dropped on `pane` (before `beforeId`, or at the end). */
  onDropTab?: (id: string, pane: string, beforeId?: string) => void;
  onTabDoubleClick?: (id: string) => void;
  onFocusPane?: (pane: string) => void;
  /** Live while a pane splitter is dragged. */
  onSplitRatio?: (splitId: string, ratio: number) => void;
  onSplitRatioEnd?: () => void;
}

/** Ratio of the first child of a split, kept inside 0.1..0.9 so a pane never collapses. */
const clampRatio = (r: number): number => Math.min(0.9, Math.max(0.1, r));

/**
 * The editor island: a tree of panes (Split Right / Split Down), each with its pill tab strip and its active view.
 *
 * Every tab's view is mounted exactly once, in a pool outside the pane tree, and its DOM node is moved into the body of
 * the pane the tab lives in. Splitting, unsplitting or moving a tab therefore never remounts a view (which would restart
 * a DB session) and keeps the editor state.
 */
export function EditorArea(props: EditorAreaProps): JSX.Element {
  const pool = new Map<string, { el: HTMLDivElement; dispose: () => void }>();
  const [bodies, setBodies] = createSignal<ReadonlyMap<string, HTMLElement>>(new Map());
  const [localRatios, setLocalRatios] = createSignal<Record<string, number>>({});

  const firstPane = () => leaves(props.tree)[0];
  const paneOf = (t: EditorTab) => t.pane ?? firstPane();
  const focused = () => props.focusedPane ?? firstPane();
  const paneTabs = (pane: string) => props.tabs.filter((t) => paneOf(t) === pane);
  const paneActive = (pane: string) => props.activeIds?.[pane] ?? paneTabs(pane)[0]?.id ?? null;
  const activeTabId = () => paneActive(focused());
  const isSplit = () => leaves(props.tree).length > 1;
  const ratio = (id: string) => clampRatio(localRatios()[id] ?? props.ratios?.[id] ?? 0.5);

  // the host's ratio wins again once it changes (the local value only covers the drag until the host echoes it back)
  createEffect(
    on(
      () => props.ratios,
      (now, prev) => {
        const changed = Object.keys({ ...prev, ...now }).filter((id) => prev?.[id] !== now?.[id]);
        if (!changed.length) return;
        setLocalRatios((m) => {
          const n = { ...m };
          for (const id of changed) delete n[id];
          return n;
        });
      },
      { defer: true },
    ),
  );

  /** Close the given tabs one after another (a close may ask for confirmation); stops when the host keeps one open. */
  const closeTabs = async (ids: string[]): Promise<void> => {
    for (const id of ids) if ((await props.onClose?.(id)) === false) return;
  };
  const defaultTabsActions = (): MenuItem[] => [
    { label: "Close Other Tabs", enabled: !!activeTabId() && !!props.onClose, run: () => void closeTabs(props.tabs.filter((t) => t.id !== activeTabId()).map((t) => t.id)) },
    { label: "Close All Tabs", enabled: !!activeTabId() && !!props.onClose, run: () => void closeTabs(props.tabs.map((t) => t.id)) },
  ];

  // create / dispose the views as tabs come and go
  createEffect(() => {
    const list = props.tabs;
    const present = new Set(list.map((t) => t.id));
    for (const [id, v] of [...pool]) {
      if (present.has(id)) continue;
      v.dispose();
      v.el.remove();
      pool.delete(id);
    }
    for (const t of list) {
      if (pool.has(t.id)) continue;
      const el = document.createElement("div");
      el.className = "dg-editor-view dg-hidden";
      // attach before mounting: editors measure themselves while they are created
      bodies().get(paneOf(t))?.appendChild(el);
      const active = () => t.id === activeTabId();
      const dispose = render(() => (props.renderView ? props.renderView(t, active) : <EditorViewPlaceholder tab={t} />), el);
      pool.set(t.id, { el, dispose });
    }
  });

  // put every view into its pane's body; only the pane's active tab is shown
  createEffect(() => {
    const b = bodies();
    for (const t of props.tabs) {
      const v = pool.get(t.id);
      const pane = paneOf(t);
      const body = b.get(pane);
      if (!v || !body) continue;
      if (v.el.parentElement !== body) body.appendChild(v.el);
      v.el.classList.toggle("dg-hidden", paneActive(pane) !== t.id);
    }
  });

  onCleanup(() => {
    for (const v of pool.values()) v.dispose();
    pool.clear();
  });

  const registerBody = (pane: string, el: HTMLElement) => {
    setBodies((m) => new Map(m).set(pane, el));
    onCleanup(() =>
      setBodies((m) => {
        if (m.get(pane) !== el) return m;
        const n = new Map(m);
        n.delete(pane);
        return n;
      }),
    );
  };

  const renderNode = (node: PaneTree): JSX.Element => {
    if (node.kind === "leaf") return <Pane pane={node.pane} registerBody={registerBody} />;
    let first!: HTMLDivElement;
    let box!: HTMLDivElement;
    const vertical = node.dir === "right"; // "right": side by side, a vertical divider
    const total = () => (vertical ? box.clientWidth : box.clientHeight) - 1;
    return (
      <div class={"dg-split dg-split-" + node.dir} ref={box}>
        <div class="dg-split-child" ref={first} style={{ flex: `${ratio(node.id)} 1 0` }}>
          {renderNode(node.a)}
        </div>
        <Splitter
          class="dg-pane-splitter"
          orientation={vertical ? "vertical" : "horizontal"}
          size={vertical ? first.offsetWidth : first.offsetHeight}
          min={120}
          onResize={(px) => {
            const r = clampRatio(px / total());
            setLocalRatios((m) => ({ ...m, [node.id]: r }));
            props.onSplitRatio?.(node.id, r);
          }}
          onResizeEnd={() => props.onSplitRatioEnd?.()}
        />
        <div class="dg-split-child" style={{ flex: `${1 - ratio(node.id)} 1 0` }}>
          {renderNode(node.b)}
        </div>
      </div>
    );
  };

  function Pane(p: { pane: string; registerBody: (pane: string, el: HTMLElement) => void }): JSX.Element {
    let moreBtn!: HTMLButtonElement;
    const items = () => paneTabs(p.pane);
    const shown = () => paneActive(p.pane);

    const showHidden = (ids: string[], anchor: HTMLElement) =>
      openMenu(
        items()
          .filter((t) => ids.includes(t.id))
          .map<MenuItem>((t) => ({ label: t.title, icon: t.icon, run: () => props.onActivate?.(t.id) })),
        { anchor, compact: true },
      );

    return (
      <div
        class="dg-pane"
        classList={{ "dg-pane-focused": focused() === p.pane }}
        data-pane={p.pane}
        ref={(el) => el.addEventListener("mousedown", () => props.onFocusPane?.(p.pane), true)}
        onFocusIn={() => props.onFocusPane?.(p.pane)}
      >
        <Show when={items().length > 0}>
          <Tabs
            variant="editor"
            items={items()}
            active={shown()}
            onSelect={(id) => props.onActivate?.(id)}
            onClose={(id) => props.onClose?.(id)}
            onUnpin={(id) => props.onUnpin?.(id)}
            onReorder={(from, to) => {
              const l = items();
              if (l[from] && l[to]) props.onMoveTab?.(l[from].id, l[to].id);
            }}
            onDropTab={(id, before) => props.onDropTab?.(id, p.pane, before)}
            onDoubleClick={(id) => props.onTabDoubleClick?.(id)}
            onShowHidden={showHidden}
            onContextMenu={(id, e) => props.tabMenu && openMenu(props.tabMenu(id), { x: e.clientX, y: e.clientY })}
            trailing={
              <ActionButton
                icon="more-vertical"
                title="Tabs Actions"
                ref={(el) => (moreBtn = el)}
                onClick={() =>
                  openMenu(
                    [
                      ...(props.tabsActions ?? defaultTabsActions()),
                      ...(items().length ? ([{ type: "separator" }] as MenuItem[]) : []),
                      ...items().map<MenuItem>((t) => ({
                        label: t.title,
                        icon: t.icon,
                        checked: t.id === shown(),
                        run: () => props.onActivate?.(t.id),
                      })),
                    ],
                    { anchor: moreBtn },
                  )
                }
              />
            }
          />
        </Show>
        <div class="dg-editor-body" ref={(el) => p.registerBody(p.pane, el)}>
          <Show when={items().length === 0}>{props.empty ?? <EditorEmptyPlaceholder />}</Show>
        </div>
      </div>
    );
  }

  return (
    <section class="dg-island dg-editor-area" classList={{ "dg-editor-split": isSplit() }} data-editor-area tabindex={-1}>
      {renderNode(props.tree)}
    </section>
  );
}
