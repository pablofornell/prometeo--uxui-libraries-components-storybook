import type { JSX } from "solid-js";

/**
 * A `.dgg` box for the grid pieces shown alone: the grid's `--g-*` palette is defined on `.dgg` (the grid root), and the
 * find bar, column search bar, side panel and text view read it. Stories only.
 */
export function GridBox(props: { children: JSX.Element; width?: string; height?: string; row?: boolean }): JSX.Element {
  return (
    <div
      class="dgg"
      style={{ width: props.width ?? "100%", height: props.height ?? "auto", "flex-direction": props.row ? "row" : "column", border: "1px solid var(--dg-border)", "user-select": "text" }}
    >
      {props.children}
    </div>
  );
}
