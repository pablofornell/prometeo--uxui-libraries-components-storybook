import { Show, createEffect, createSignal, type JSX } from "solid-js";
import { ActionButton } from "../ui/ActionButton";
import { type MenuItem, openMenu } from "../ui/Menu";
import type { StretchDir, ToolWindowAnchor } from "./types";

const ANCHORS: [ToolWindowAnchor, string][] = [
  ["left", "Left"],
  ["right", "Right"],
  ["bottom", "Bottom"],
];
const STRETCH: [StretchDir, string, string][] = [
  ["left", "Stretch to Left", "Ctrl+Shift+Left"],
  ["right", "Stretch to Right", "Ctrl+Shift+Right"],
  ["top", "Stretch to Top", "Ctrl+Shift+Up"],
  ["bottom", "Stretch to Bottom", "Ctrl+Shift+Down"],
];

export interface ToolWindowOptionsInput {
  anchor: ToolWindowAnchor;
  maximized?: boolean;
  /** Directions the window can still be stretched to (all enabled when omitted). */
  stretchDirs?: StretchDir[];
  /** Window specific items shown first. */
  extra?: MenuItem[];
  onMove?: (anchor: ToolWindowAnchor) => void;
  onStretch?: (dir: StretchDir) => void;
  onToggleMaximize?: () => void;
  onHide?: () => void;
}

/** The ⋮ menu of a tool window header: window specific items, Move To, Resize, Maximize, Hide. */
export function toolWindowOptions(o: ToolWindowOptionsInput): MenuItem[] {
  const extra = o.extra ?? [];
  const dirs = o.stretchDirs ?? STRETCH.map(([d]) => d);
  return [
    ...extra,
    ...(extra.length ? [{ type: "separator" } as MenuItem] : []),
    {
      label: "Move To",
      children: ANCHORS.map<MenuItem>(([a, label]) => ({ label, enabled: o.anchor !== a, run: () => o.onMove?.(a) })),
    },
    {
      label: "Resize",
      children: STRETCH.map<MenuItem>(([d, label, shortcut]) => ({
        label,
        shortcut,
        enabled: dirs.includes(d),
        run: () => o.onStretch?.(d),
      })),
    },
    {
      label: o.maximized ? "Restore Tool Window Size" : "Maximize Tool Window",
      shortcut: "Ctrl+Shift+'",
      run: () => o.onToggleMaximize?.(),
    },
    { type: "separator" },
    { label: "Hide", shortcut: "Shift+Escape", icon: "hide", run: () => o.onHide?.() },
  ];
}

export interface ToolWindowPanelProps {
  id: string;
  title: string;
  /** Dock the window sits in (picks the grid area of `Shell`). Default "left". */
  anchor?: ToolWindowAnchor;
  /** Shown or hidden (CSS); the body is mounted the first time it is shown and then kept alive. Default true. */
  visible?: boolean;
  /** The window that has (or last had) the focus: its header actions stay visible. */
  active?: boolean;
  maximized?: boolean;
  /** Content next to the title (e.g. result tabs). */
  header?: JSX.Element;
  /** Header buttons left of ⋮ and — (locate, expand all, collapse all, ...). */
  headerActions?: JSX.Element;
  /** 34px toolbar under the header. */
  toolbar?: JSX.Element;
  /** The window body. */
  children?: JSX.Element;
  /** Window specific items at the top of the ⋮ menu. */
  extraOptions?: MenuItem[];
  stretchDirs?: StretchDir[];
  style?: JSX.CSSProperties;
  onHide?: () => void;
  onToggleMaximize?: () => void;
  onMove?: (anchor: ToolWindowAnchor) => void;
  onStretch?: (dir: StretchDir) => void;
  /** Focus entered the window. */
  onActivate?: () => void;
}

/**
 * A tool window island: 40px header (title, header content, hover actions ⋮ and —), optional toolbar, body.
 * Where it sits (left / right / bottom grid area) follows its `anchor`, see `Shell`.
 */
export function ToolWindowPanel(props: ToolWindowPanelProps): JSX.Element {
  const visible = () => props.visible ?? true;
  const anchor = () => props.anchor ?? "left";
  const [mounted, setMounted] = createSignal(visible());
  createEffect(() => visible() && setMounted(true));
  let optionsBtn!: HTMLButtonElement;

  const options = () =>
    toolWindowOptions({
      anchor: anchor(),
      maximized: props.maximized,
      stretchDirs: props.stretchDirs,
      extra: props.extraOptions,
      onMove: props.onMove,
      onStretch: props.onStretch,
      onToggleMaximize: props.onToggleMaximize,
      onHide: props.onHide,
    });

  return (
    <Show when={mounted()}>
      <section
        class={"dg-island dg-toolwindow dg-toolwindow-" + props.id}
        classList={{ "dg-hidden": !visible(), "dg-active": !!props.active, "dg-maximized": !!props.maximized }}
        data-toolwindow={props.id}
        data-anchor={anchor()}
        tabindex={-1}
        style={props.style}
        onFocusIn={() => props.onActivate?.()}
      >
        <header
          class="dg-tw-header"
          onDblClick={(e) => {
            // double click on the bare header (not on its buttons / tabs) maximizes or restores the window
            const t = e.target as HTMLElement;
            if (t === e.currentTarget || t.classList.contains("dg-tw-title") || t.classList.contains("dg-tw-header-slot")) props.onToggleMaximize?.();
          }}
        >
          <span class="dg-tw-title">{props.title}</span>
          <div class="dg-tw-header-slot">{props.header}</div>
          <div class="dg-tw-actions">
            {props.headerActions}
            <ActionButton icon="more-vertical" title="Options" ref={(el) => (optionsBtn = el)} onClick={() => openMenu(options(), { anchor: optionsBtn })} />
            <ActionButton icon="hide" title="Hide" shortcut="Shift+Escape" onClick={() => props.onHide?.()} />
          </div>
        </header>
        {props.toolbar}
        <div class="dg-tw-body">{props.children}</div>
      </section>
    </Show>
  );
}
