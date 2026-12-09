import type { JSX } from "solid-js";

/** A bounded box for the shell pieces (the app root is `height: 100%`). Stories only. */
export function Window(props: { children: JSX.Element; height?: string }): JSX.Element {
  return <div style={{ height: props.height ?? "100vh", width: "100%", display: "flex", "flex-direction": "column", "min-height": 0 }}>{props.children}</div>;
}
