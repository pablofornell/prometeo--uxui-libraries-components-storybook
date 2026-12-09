/**
 * Command palette: fuzzy search over pages, actions and recent runs. Port of `components/command_palette.rs`.
 *
 * The app built the commands from its state and ran them through its router. Here the commands
 * are a prop and `onRun` receives the chosen one. `buildCommands` rebuilds the app's default
 * command list (pages, actions, recent runs) for a host that wants the same palette.
 */
import { createEffect, createMemo, createSignal, For, on, onCleanup, Show } from 'solid-js';
import type { RunRecord, Theme } from '../domain';
import { fuzzyMatch, type FuzzyMatch } from '../lib/fuzzy';
import { pageIcon, pageLabel, pagePath, PAGES, resultsPath, shortcutHint } from '../lib/nav';
import { Icon, type IconKind } from './Icons';
import { rememberFocus, restoreFocus } from './Modal';
import * as modalStack from './modalStack';

/** What a palette entry does. The host runs it. */
export type PaletteAction =
  | { type: 'go'; path: string }
  | { type: 'toggle-theme' }
  | { type: 'start-run' }
  | { type: 'show-help' }
  | { type: 'reload' }
  | { type: 'custom'; id: string };

/** One entry of the palette. */
export interface PaletteCommand {
  title: string;
  /** Group label, shown on the right (for example `Navigation`). */
  group: string;
  /** Shortcut or status text. */
  hint?: string;
  action: PaletteAction;
  icon: IconKind;
}

/** The default commands of the app: every page, the actions and the first 12 runs. */
export function buildCommands(theme: Theme, runs: readonly RunRecord[]): PaletteCommand[] {
  const commands: PaletteCommand[] = PAGES.map((page) => ({
    title: `Go to ${pageLabel(page)}`,
    group: 'Navigation',
    hint: shortcutHint(page),
    action: { type: 'go', path: pagePath(page) },
    icon: pageIcon(page),
  }));
  commands.push(
    { title: 'Start run', group: 'Actions', hint: 'Ctrl+Enter', action: { type: 'start-run' }, icon: 'play' },
    { title: 'Switch theme', group: 'Actions', hint: 't', action: { type: 'toggle-theme' }, icon: theme === 'dark' ? 'sun' : 'moon' },
    { title: 'Reload data', group: 'Actions', hint: '', action: { type: 'reload' }, icon: 'refresh' },
    { title: 'Show keyboard shortcuts', group: 'Actions', hint: '?', action: { type: 'show-help' }, icon: 'keyboard' },
  );
  for (const run of runs.slice(0, 12)) {
    commands.push({
      title: `Open run: ${run.name}`,
      group: 'Recent runs',
      hint: run.status,
      action: { type: 'go', path: resultsPath(run.id) },
      icon: 'bar-chart',
    });
  }
  return commands;
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  commands: readonly PaletteCommand[];
  /** Runs the chosen command. The palette closes first. */
  onRun: (command: PaletteCommand) => void;
}

/** The palette dialog. The app opened it with `Ctrl+Shift+P`. */
export function CommandPalette(props: CommandPaletteProps) {
  const [query, setQuery] = createSignal('');
  const [selected, setSelected] = createSignal(0);
  let input: HTMLInputElement | undefined;

  const results = createMemo(() => {
    const q = query();
    const hits: [number, PaletteCommand, FuzzyMatch][] = [];
    (props.open ? props.commands : []).forEach((c, i) => {
      const m = fuzzyMatch(q, c.title);
      if (m) hits.push([i, c, m]);
    });
    hits.sort((a, b) => b[2].score - a[2].score || a[0] - b[0]);
    return hits.map(([, c, m]) => [c, m] as const);
  });

  createEffect(
    on(
      () => props.open,
      (open) => {
        if (open) {
          setQuery('');
          setSelected(0);
          queueMicrotask(() => input?.focus());
        }
      },
    ),
  );
  createEffect(on(query, () => setSelected(0), { defer: true }));

  const run = (command: PaletteCommand) => {
    props.onClose();
    props.onRun(command);
  };

  const onKey = (event: KeyboardEvent) => {
    const count = results().length;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (count > 0) setSelected((s) => (s + 1) % count);
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (count > 0) setSelected((s) => (s + count - 1) % count);
        break;
      case 'Enter': {
        event.preventDefault();
        const chosen = results()[selected()];
        if (chosen) run(chosen[0]);
        break;
      }
    }
  };

  return (
    <Show when={props.open}>
      {(() => {
        // `Esc` closes only the top modal. The key is marked as used with `preventDefault`.
        const modal = modalStack.push();
        // The focus goes back to the control that had it.
        rememberFocus(modal);
        const listener = (event: KeyboardEvent) => {
          if (event.key === 'Escape' && !event.defaultPrevented && modalStack.isTop(modal)) {
            event.preventDefault();
            props.onClose();
          }
        };
        window.addEventListener('keydown', listener);
        onCleanup(() => {
          window.removeEventListener('keydown', listener);
          modalStack.remove(modal);
          restoreFocus(modal, '');
        });
        return (
          <div
            class="modal-backdrop fixed inset-0 z-50 flex items-start justify-center pt-[14vh] bg-overlay"
            onMouseDown={(ev) => {
              if (ev.target === ev.currentTarget) props.onClose();
            }}
          >
            <div
              class="modal-pop flex flex-col w-(--palette-w) max-w-[94vw] max-h-[60vh] bg-bg-2 border border-glass-border rounded-lg shadow-pop overflow-hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Command palette"
            >
              <div class="flex items-center gap-2 px-3 h-(--dialog-head-h) border-b border-border bg-glass-2">
                <Icon kind="search" class="text-text-1" />
                <input
                  ref={input}
                  class="flex-1 bg-transparent outline-none text-md"
                  placeholder="Type a command or a run name..."
                  spellcheck={false}
                  value={query()}
                  onInput={(ev) => setQuery(ev.currentTarget.value)}
                  onKeyDown={onKey}
                />
                <span class="text-xs text-text-1 border border-glass-border bg-glass-2 rounded-xs px-1">Esc</span>
              </div>
              <ul class="flex-1 overflow-auto py-1" role="listbox">
                <For each={results()}>
                  {([command, matched], index) => (
                    <li
                      role="option"
                      class={
                        selected() === index()
                          ? 'row-selected flex items-center gap-2.5 px-3 h-8 cursor-pointer'
                          : 'flex items-center gap-2.5 px-3 h-8 cursor-pointer hover:bg-glass-2'
                      }
                      onMouseMove={() => setSelected(index())}
                      onClick={() => run(command)}
                    >
                      <Icon kind={command.icon} class="text-text-1" />
                      <span class="flex-1 truncate">
                        <For each={[...command.title]}>
                          {(ch, i) => (
                            <span class={matched.positions.includes(i()) ? 'text-brand-2-text font-semibold' : ''}>{ch}</span>
                          )}
                        </For>
                      </span>
                      <span class="text-xs text-text-1">{command.hint}</span>
                      <span class="text-2xs uppercase tracking-wide text-text-1 w-20 text-right">{command.group}</span>
                    </li>
                  )}
                </For>
                <Show when={results().length === 0}>
                  <li class="px-3 py-6 text-center text-text-1">No command matches.</li>
                </Show>
              </ul>
            </div>
          </div>
        );
      })()}
    </Show>
  );
}
