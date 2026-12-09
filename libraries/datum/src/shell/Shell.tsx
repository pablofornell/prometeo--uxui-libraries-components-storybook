import { Show, createEffect, createSignal, on, onCleanup, onMount, type JSX } from "solid-js";
import { Splitter } from "../ui/Splitter";
import type { ToolWindowAnchor } from "./types";

export const MIN_LEFT = 160;
export const MIN_RIGHT = 160;
export const MIN_BOTTOM = 100;
export const MIN_EDITOR_W = 240;
export const MIN_EDITOR_H = 120;
/** Gap between islands (the splitter width). */
export const GAP = 5;
/** Body padding left + right, and the main toolbar + status bar + header heights the bottom window never takes. */
const BODY_PAD_X = 13;
const BODY_RESERVED_Y = 41;

export interface ShellProps {
  /** Tool window panels (`ToolWindowPanel`) per dock; each panel carries its own `anchor`, the docks only exist to make the sizes explicit. */
  left?: JSX.Element;
  right?: JSX.Element;
  bottom?: JSX.Element;
  /** Width / height in px of the left, right and bottom dock; 0 (or omitted) = no window shown there. */
  leftSize?: number;
  rightSize?: number;
  bottomSize?: number;
  /** A maximized tool window spans the editor area (a bottom one the whole island area). */
  maximized?: ToolWindowAnchor | null;
  /** Live while a splitter is dragged (the new size already clamped to what fits). */
  onResize?: (anchor: ToolWindowAnchor, px: number) => void;
  /** Drag ended: persist here. */
  onResizeEnd?: (anchor: ToolWindowAnchor, px: number) => void;
  /** The editor island (`EditorArea`). */
  children?: JSX.Element;
}

/**
 * The island layout: a grid with a left, a right and a bottom dock around the editor. Every tool window panel
 * stays at the same place in the DOM (its body keeps its state when it is moved to another anchor); its anchor
 * only picks the grid area (shell.css). Sizes come in as props; dragging a splitter calls `onResize` and moves the
 * dock meanwhile, so the shell also works without a store behind it (a prop change takes over again).
 */
export function Shell(props: ShellProps): JSX.Element {
  let body!: HTMLDivElement;
  const [box, setBox] = createSignal({ w: 1600, h: 900 });
  const [drag, setDrag] = createSignal<Partial<Record<ToolWindowAnchor, number>>>({});

  onMount(() => {
    const measure = () => setBox({ w: body.clientWidth, h: body.clientHeight });
    const ro = new ResizeObserver(measure);
    ro.observe(body);
    measure();
    onCleanup(() => ro.disconnect());
  });

  const prop = (a: ToolWindowAnchor): number => (a === "left" ? props.leftSize : a === "right" ? props.rightSize : props.bottomSize) ?? 0;
  // a new size from the host wins over the last drag
  createEffect(on([() => props.leftSize, () => props.rightSize, () => props.bottomSize], () => setDrag({}), { defer: true }));
  const raw = (a: ToolWindowAnchor): number => (prop(a) > 0 ? (drag()[a] ?? prop(a)) : 0);
  const shown = (a: ToolWindowAnchor) => prop(a) > 0;

  const minOf = (a: ToolWindowAnchor) => (a === "left" ? MIN_LEFT : a === "right" ? MIN_RIGHT : MIN_BOTTOM);
  /** Largest size of the dock that still leaves the editor its minimum. */
  const maxSizeOf = (a: ToolWindowAnchor): number => {
    if (a === "bottom") return Math.max(MIN_BOTTOM, box().h - MIN_EDITOR_H - BODY_RESERVED_Y - GAP);
    const free = box().w - BODY_PAD_X - MIN_EDITOR_W - GAP;
    if (a === "right") return Math.max(MIN_RIGHT, free - (shown("left") ? MIN_LEFT + GAP : 0));
    return Math.max(MIN_LEFT, free - (shown("right") ? effectiveSize("right") + GAP : 0));
  };
  const effectiveSize = (a: ToolWindowAnchor): number => (shown(a) ? Math.max(minOf(a), Math.min(raw(a), maxSizeOf(a))) : 0);

  const maxAnchor = () => props.maximized ?? null;
  const splitter = (a: ToolWindowAnchor) => shown(a) && maxAnchor() !== a && !(a !== "bottom" && maxAnchor() === "bottom");

  const columns = () => {
    const l = effectiveSize("left");
    const r = effectiveSize("right");
    return `${l}px ${l ? GAP : 0}px minmax(0, 1fr) ${r ? GAP : 0}px ${r}px`;
  };
  const rows = () => {
    const b = effectiveSize("bottom");
    return maxAnchor() === "bottom" ? "0px 0px minmax(0, 1fr)" : `minmax(0, 1fr) ${b ? GAP : 0}px ${b}px`;
  };

  const sizeOf = (a: ToolWindowAnchor) => ({
    size: effectiveSize(a),
    onResize: (px: number) => {
      setDrag((d) => ({ ...d, [a]: px }));
      props.onResize?.(a, px);
    },
    onResizeEnd: (px: number) => props.onResizeEnd?.(a, px),
  });

  return (
    <div
      class="dg-body"
      ref={body}
      data-max={maxAnchor() ?? undefined}
      style={{ "grid-template-columns": columns(), "grid-template-rows": rows() }}
    >
      {props.left}
      {props.right}
      {props.bottom}
      <Show when={splitter("left")}>
        <Splitter class="dg-split-left" orientation="vertical" {...sizeOf("left")} min={MIN_LEFT} max={() => maxSizeOf("left")} />
      </Show>
      {props.children}
      <Show when={splitter("right")}>
        <Splitter class="dg-split-right" orientation="vertical" {...sizeOf("right")} min={MIN_RIGHT} max={() => maxSizeOf("right")} reverse />
      </Show>
      <Show when={splitter("bottom")}>
        <Splitter class="dg-split-bottom" orientation="horizontal" {...sizeOf("bottom")} min={MIN_BOTTOM} max={() => maxSizeOf("bottom")} reverse />
      </Show>
    </div>
  );
}

export interface AppFrameProps {
  /** `MainToolbar`. */
  toolbar?: JSX.Element;
  /** `StatusBar`. */
  statusBar?: JSX.Element;
  /** The body: a `Shell`. */
  children?: JSX.Element;
  class?: string;
}

/** The window: main toolbar on top, the `Shell` in the middle, the status bar at the bottom (the app's `.dg-app` root). */
export function AppFrame(props: AppFrameProps): JSX.Element {
  return (
    <div class={"dg-app" + (props.class ? " " + props.class : "")}>
      {props.toolbar}
      {props.children}
      {props.statusBar}
    </div>
  );
}
