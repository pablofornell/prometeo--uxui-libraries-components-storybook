import { type JSX } from "solid-js";
import { Icon } from "./Icon";

export interface WindowControlsProps {
  onMinimize?: () => void;
  onToggleMaximize?: () => void;
  onClose?: () => void;
}

/**
 * Spread on the empty parts of the title bar so the window can be dragged and a double-click maximizes it:
 *
 *   <div class="my-titlebar" {...dragRegionFor(() => toggleMaximize())}>…</div>
 *
 * (Tauri only honours `data-tauri-drag-region` on the element that was clicked, not its children.)
 */
export const dragRegionFor = (onToggleMaximize: () => void) =>
  ({
    "data-tauri-drag-region": true,
    onDblClick: (e: MouseEvent) => {
      if (e.target === e.currentTarget) onToggleMaximize();
    },
  }) as const;

/**
 * Drag region without a double-click action.
 * @deprecated Use `dragRegionFor(onToggleMaximize)`: the title bar should maximize the window on double-click.
 */
export const dragRegion = dragRegionFor(() => {});

/** The three window buttons (minimize, maximize, close), 46 x 40 px each, at the right of the title bar. The host app supplies the actions. */
export function WindowControls(props: WindowControlsProps): JSX.Element {
  return (
    <div class="dg-wc-group">
      <button type="button" class="dg-wc" aria-label="Minimize" title="Minimize" onClick={() => props.onMinimize?.()}>
        <Icon name="minimize" />
      </button>
      <button type="button" class="dg-wc" aria-label="Maximize" title="Maximize" onClick={() => props.onToggleMaximize?.()}>
        <Icon name="maximize" />
      </button>
      <button type="button" class="dg-wc dg-wc-close" aria-label="Close" title="Close" onClick={() => props.onClose?.()}>
        <Icon name="close" />
      </button>
    </div>
  );
}
