/** Timeframe control of the price chart. Port of `TimeframeBar` in `charts/timeframe.rs`. */
import { For, Show } from 'solid-js';
import { label, type Timeframe } from './resample';
import type { Menu } from './timeframe';

export interface TimeframeBarProps {
  /** The entries and their reasons. Nothing renders inside the group while it is `undefined`. */
  menu: Menu | undefined;
  /** The timeframe that the control marks. */
  selected: Timeframe | undefined;
  /** Called with an available timeframe. A button that is off does not call it. */
  onSelect: (timeframe: Timeframe) => void;
}

/** A row of buttons, one for each timeframe. An unavailable button explains itself in its tooltip. */
export function TimeframeBar(props: TimeframeBarProps) {
  return (
    <div
      class="inline-flex h-5 rounded-xs border border-glass-border bg-glass-2 overflow-hidden text-xs pointer-events-auto"
      role="group"
      aria-label="Chart timeframe"
    >
      <Show when={props.menu} keyed>
        {(menu) => (
          <For each={menu.options}>
            {(option) => {
              const timeframe = option.timeframe;
              const blocked = menu.plan(timeframe) === undefined;
              return (
                <button
                  type="button"
                  title={menu.tooltip(option)}
                  aria-disabled={blocked ? 'true' : 'false'}
                  data-timeframe={label(timeframe)}
                  class={
                    blocked
                      ? 'px-1.5 inline-flex items-center gap-1 text-text-1 opacity-40 cursor-not-allowed'
                      : props.selected === timeframe
                        ? 'px-1.5 inline-flex items-center gap-1 bg-bg-active text-accent-2 font-medium'
                        : 'px-1.5 inline-flex items-center gap-1 text-text-1 hover:bg-bg-hover'
                  }
                  onClick={() => {
                    if (!blocked) props.onSelect(timeframe);
                  }}
                >
                  {label(timeframe)}
                  <Show when={option.is_backtest}>
                    <span class="h-1.5 w-1.5 rounded-full bg-brand-2" />
                  </Show>
                </button>
              );
            }}
          </For>
        )}
      </Show>
    </div>
  );
}
