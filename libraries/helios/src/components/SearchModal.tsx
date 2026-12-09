/**
 * Search modal: one component for the runs of Results and the strategies of Strategies.
 * Port of `components/search_modal.rs`.
 *
 * `SearchButton` opens it. `SearchModal` draws it. The modal has a large search field, a filter
 * chip for each facet with a menu, a date filter, sort and group menus, grouped results with
 * sticky headers, a preview pane, a footer with keyboard hints, recent items, and loading
 * and empty states. All search logic is in `lib/search.ts`, which unit tests cover.
 *
 * Keys: `Ctrl+K` and `/` open it (`SearchButton` with `shortcut`). `ArrowUp` and `ArrowDown` move
 * the selection and wrap around. `PageUp` and `PageDown` move by a page. `Enter` opens the
 * selected item. `Esc` closes a menu first, then the modal. The focus stays in the field. The
 * field is a combobox, and the results are a listbox that the field points to with
 * `aria-activedescendant`.
 *
 * App coupling: the Rust component reads `AppState::search_open`. Here the host passes `open` and
 * `onClose`, and `SearchButton` gets `onClick` and `shortcut`.
 */
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  Index,
  type Accessor,
  type JSX,
  on,
  onCleanup,
  onMount,
  type Setter,
  Show,
  Switch,
  Match,
  untrack,
} from 'solid-js';
import type { Timestamp } from '../domain';
import * as fmt from '../lib/fmt';
import * as search from '../lib/search';
import type { Cell, Entry, Facet, Filters, Hit, Kind, Layout, Mark, Row } from '../lib/search';
import * as shortcuts from '../lib/shortcuts';
import * as storage from '../lib/storage';
import { Badge, type BadgeTone } from './Badge';
import { Icon, type IconKind } from './Icons';
import { Modal } from './Modal';
import * as modalStack from './modalStack';

/** Width of the three number columns, in the same order as `kindColumns`. */
const COLUMN_WIDTHS = ['w-16', 'w-14', 'w-20'] as const;
/** Rows that `PageUp` and `PageDown` skip. */
const PAGE_STEP = 8;
/** Elements in a menu that the arrow keys visit. */
const MENU_ITEMS = '[role^="menuitem"]';

// ---- small DOM helpers ----

const elementById = (id: string): HTMLElement | null => document.getElementById(id);

function focusId(id: string) {
  elementById(id)?.focus();
}

const targetElement = (event: Event): Element | null => (event.target instanceof Element ? event.target : null);

const menuOf = (event: Event): Element | null => targetElement(event)?.closest('[data-menu]') ?? null;

/** The items of a menu, in order. */
const menuItems = (menu: Element): HTMLElement[] => [...menu.querySelectorAll<HTMLElement>(MENU_ITEMS)];

/** Moves the focus inside a menu. Returns `true` when the key moved it. */
function moveInMenu(event: KeyboardEvent, menu: Element): boolean {
  const items = menuItems(menu);
  if (items.length === 0) return false;
  const active = document.activeElement;
  const found = items.findIndex((el) => el === active);
  const current = found >= 0 ? found : undefined;
  const last = items.length - 1;
  let next: number;
  switch (event.key) {
    case 'ArrowDown':
      next = current === undefined ? 0 : search.step(current, items.length, true);
      break;
    case 'Home':
      next = 0;
      break;
    case 'ArrowUp':
      next = current === undefined ? last : search.step(current, items.length, false);
      break;
    case 'End':
      next = last;
      break;
    default:
      return false;
  }
  items[next].focus();
  return true;
}

/** Puts the focus on the first checked item of a menu, or on its first item. */
function focusFirstItem(menu: Element) {
  const items = menuItems(menu);
  (items.find((el) => el.getAttribute('aria-checked') === 'true') ?? items[0])?.focus();
}

/**
 * Puts the focus back on the menu item with this value. A menu draws its items again when a
 * count changes, and the focus would be lost otherwise.
 */
function refocusValue(value: string) {
  setTimeout(() => {
    for (const el of document.querySelectorAll<HTMLElement>('[data-menu] [data-value]')) {
      if (el.getAttribute('data-value') === value) {
        el.focus();
        return;
      }
    }
  }, 0);
}

function scrollToOption(id: string) {
  setTimeout(() => elementById(id)?.scrollIntoView({ block: 'nearest' }), 0);
}

// ---- ids and storage ----

const buttonId = (kind: Kind) => `search-button-${search.kindKey(kind)}`;
const inputIdOf = (kind: Kind) => `search-input-${search.kindKey(kind)}`;
const chipId = (kind: Kind, menu: string) => `search-${search.kindKey(kind)}-chip-${menu.replaceAll(':', '-')}`;
const rootId = (kind: Kind, menu: string) => `search-${search.kindKey(kind)}-root-${menu.replaceAll(':', '-')}`;
const storageKey = (kind: Kind, name: string) => `search.${search.kindKey(kind)}.${name}`;

const loadList = (kind: Kind, name: string): string[] => {
  const text = storage.get(storageKey(kind, name));
  return text === undefined ? [] : search.decodeList(text);
};

const saveList = (kind: Kind, name: string, list: readonly string[]) =>
  storage.set(storageKey(kind, name), search.encodeList(list));

function polarityClass(cell: Cell): string {
  if (cell.text === fmt.DASH) return 'text-text-1';
  switch (cell.polarity) {
    case 'positive':
      return 'text-profit';
    case 'negative':
      return 'text-loss';
    case 'neutral':
      return 'text-text-0';
  }
}

function markTone(mark: Mark): BadgeTone {
  switch (mark) {
    case 'good':
      return 'up';
    case 'bad':
      return 'danger';
    case 'active':
      return 'live';
    case 'idle':
      return 'neutral';
    case 'warn':
      return 'warn';
  }
}

// ---- button ----

export interface SearchButtonProps {
  /** What the view searches. Sets the label and the element id. */
  kind: Kind;
  /** Extra classes for the button. */
  class?: string;
  /** Called when the user opens the search: a click, or a shortcut when `shortcut` is set. */
  onClick: () => void;
  /**
   * Install the window shortcuts of the view: `Ctrl+K` / `Cmd+K` (a toggle: see `open`), and `/` when the focus
   * is not in a field and no modal is open. Both call `onClick`.
   */
  shortcut?: boolean;
  /**
   * The search is open. With `shortcut`, `Ctrl+K` closes an open search (`onClose`) and does
   * nothing while another modal is open. Without it, `Ctrl+K` cannot tell.
   */
  open?: boolean;
  /** Called when `Ctrl+K` asks to close the open search. */
  onClose?: () => void;
}

/**
 * The button that opens the search of the view. It shows the keys.
 *
 * With `shortcut` set, the button also registers `Ctrl+K` and `/`. The registration ends when
 * the button goes away.
 */
export function SearchButton(props: SearchButtonProps) {
  const command = shortcuts.commandKey();
  const label = () => `Search ${search.kindPlural(props.kind)}`;

  createEffect(() => {
    if (!props.shortcut) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.isComposing) return;
      const open = () => {
        ev.preventDefault();
        props.onClick();
      };
      if (shortcuts.isSearchKey(ev)) {
        // The key is ours even when it does nothing, as in the app.
        const action = shortcuts.searchToggle(props.open ?? false, modalStack.isEmpty());
        if (action === 'open') open();
        else {
          ev.preventDefault();
          if (action === 'close') props.onClose?.();
        }
      } else if (ev.key === '/' && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !shortcuts.isTyping(ev) && modalStack.isEmpty()) {
        open();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    onCleanup(() => window.removeEventListener('keydown', onKeyDown));
  });

  return (
    <button
      id={buttonId(props.kind)}
      type="button"
      class={`inline-flex items-center gap-2 h-7 px-2.5 rounded-sm border border-border bg-transparent text-sm text-text-1 hover:bg-bg-hover hover:text-text-0 ${props.class ?? ''}`}
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+K Meta+K /"
      aria-label={label()}
      title={`${label()} (${command} K or /)`}
      onClick={() => props.onClick()}
    >
      <Icon kind="search" size={14} />
      <span class="flex-1 text-left truncate">{label()}</span>
      <kbd class="text-2xs border border-glass-border bg-glass-2 rounded-xs px-1 text-text-1">{`${command} K`}</kbd>
      <kbd class="text-2xs border border-glass-border bg-glass-2 rounded-xs px-1.5 text-text-1">/</kbd>
    </button>
  );
}

// ---- modal ----

export interface SearchModalProps {
  /** What the modal searches. */
  kind: Kind;
  /**
   * The items. It should be empty while the modal is closed, so that the page builds the entries
   * only when the user opens the search.
   */
  entries: Entry[];
  /** The items are loading. With no entries, the modal shows a skeleton. */
  loading?: boolean;
  /** Receives the id of the entry that the user opens. The modal closes first (`onClose`). */
  onChoose: (id: string) => void;
  /** Title of the empty state, when there are no items. */
  emptyTitle: string;
  /** Hint of the empty state. */
  emptyHint: string;
  /** The error of the last load. The modal shows it with a retry button. */
  error?: string;
  /** Loads the items again. The retry buttons show only when this is set. */
  onRetry?: () => void;
  /** Show the modal. */
  open: boolean;
  /** Called when the modal asks to close: `Esc`, a click on the backdrop, or a chosen item. */
  onClose: () => void;
  /** The current time, for the date filters and groups. Default: the time when the modal opens. */
  now?: Timestamp;
}

/**
 * The search modal. It shows when `open` is `true`.
 *
 * The panel is built when the modal opens, so the query, the filters and the selection start
 * fresh each time. The sort and the group come back from storage.
 */
export function SearchModal(props: SearchModalProps) {
  const [menu, setMenu] = createSignal<string | undefined>(undefined);
  const onEscape = (): boolean => {
    const name = untrack(menu);
    if (name === undefined) return false;
    setMenu(undefined);
    focusId(chipId(props.kind, name));
    return true;
  };
  return (
    <Modal
      open={props.open}
      onClose={props.onClose}
      label={`Search ${search.kindPlural(props.kind)}`}
      returnFocus={buttonId(props.kind)}
      home={inputIdOf(props.kind)}
      onEscape={onEscape}
      class="flex flex-col w-[min(var(--search-w),100%)] h-[min(var(--search-h),100%)] bg-bg-2 border border-glass-border rounded-lg shadow-pop overflow-hidden"
    >
      {/* A change of kind builds a new panel, because the panel reads `kind` once. */}
      <Show when={props.kind} keyed>
        {(kind) => (
          <SearchPanel
            kind={kind}
            entries={props.entries}
            loading={props.loading ?? false}
            onChoose={props.onChoose}
            menu={menu}
            setMenu={setMenu}
            emptyTitle={props.emptyTitle}
            emptyHint={props.emptyHint}
            error={props.error}
            onRetry={props.onRetry}
            onClose={props.onClose}
            now={props.now}
          />
        )}
      </Show>
    </Modal>
  );
}

/** What the chips and menus share with the panel. */
interface ChipContext {
  kind: Kind;
  entries: Accessor<Entry[]>;
  hits: Accessor<Hit[]>;
  filters: Accessor<Filters>;
  setFilters: Setter<Filters>;
  now: Timestamp;
  menu: Accessor<string | undefined>;
  setMenu: Setter<string | undefined>;
}

interface PanelProps {
  kind: Kind;
  entries: Entry[];
  loading: boolean;
  onChoose: (id: string) => void;
  menu: Accessor<string | undefined>;
  setMenu: Setter<string | undefined>;
  emptyTitle: string;
  emptyHint: string;
  error: string | undefined;
  onRetry: (() => void) | undefined;
  onClose: () => void;
  now: Timestamp | undefined;
}

function SearchPanel(props: PanelProps) {
  const kind = props.kind;
  const listId = `search-list-${search.kindKey(kind)}`;
  const inputId = inputIdOf(kind);
  const now: Timestamp = props.now ?? Date.now();
  const plural = search.kindPlural(kind);
  const entries = () => props.entries;

  props.setMenu(undefined);
  const [query, setQuery] = createSignal('');
  const [filters, setFilters] = createSignal<Filters>(search.emptyFilters());
  const storedSort = storage.get(storageKey(kind, 'sort'));
  const [sort, setSort] = createSignal<search.Sort>(
    (storedSort === undefined ? undefined : search.parseSort(kind, storedSort)) ?? 'relevance',
  );
  const storedGroup = storage.get(storageKey(kind, 'group'));
  const [group, setGroup] = createSignal<search.Group>(
    (storedGroup === undefined ? undefined : search.parseGroup(kind, storedGroup)) ?? 'none',
  );
  // The selection belongs to an item. `selectedKey` names it and `anchor` is the position
  // that the selection keeps when the item is gone. See `resolveSelection`.
  const [selectedKey, setSelectedKey] = createSignal<string | undefined>(undefined);
  const [anchor, setAnchor] = createSignal(0);
  const [cap, setCap] = createSignal(search.PAGE_SIZE);
  const [recentIds, setRecentIds] = createSignal<string[]>(loadList(kind, 'recent'));
  const [recentQueries, setRecentQueries] = createSignal<string[]>(loadList(kind, 'queries'));
  let input!: HTMLInputElement;

  // The text match is the costly step. It runs again only when the query or the entries change.
  const hits = createMemo(() => search.textHits(entries(), query()));
  const listing = createMemo(() =>
    search.buildListing(entries(), hits(), filters(), search.listOptions(sort(), group(), kind, now, cap())),
  );
  const showRecent = createMemo(
    () => query().trim() === '' && search.filtersIsEmpty(filters()) && !props.loading,
  );
  const layout = createMemo<Layout>(() => {
    const recent = showRecent() ? search.resolveRecent(entries(), recentIds())[0] : [];
    return search.layout(listing(), recent, kind);
  });
  const hasEntries = () => entries().length > 0;

  // Drop the recent ids of items that no longer exist.
  createEffect(() => {
    if (props.loading) return;
    const all = entries();
    if (all.length === 0) return;
    const ids = untrack(recentIds);
    const [, kept] = search.resolveRecent(all, ids);
    if (kept.length !== ids.length) {
      saveList(kind, 'recent', kept);
      setRecentIds(kept);
    }
  });

  const keys = createMemo(() => search.layoutKeys(layout(), entries()));
  // The position of the selection. It follows the item when the list changes.
  const selected = createMemo(() =>
    search.resolveSelection(keys(), layout().more > 0, selectedKey(), anchor()),
  );
  // Keep the key and the anchor in step with the position.
  createEffect(() => {
    const pos = selected();
    const key = keys()[pos] ?? (layout().more > 0 ? search.MORE_KEY : undefined);
    if (key !== untrack(selectedKey)) setSelectedKey(key);
    if (untrack(anchor) !== pos) setAnchor(pos);
  });
  // The user moves the selection. Only the user scrolls it into view.
  const select = (pos: number, scroll: boolean) => {
    setSelectedKey(keys()[pos] ?? search.MORE_KEY);
    setAnchor(pos);
    if (scroll) scrollToOption(`${listId}-opt-${pos}`);
  };
  // A new query or filter starts at the first result and at the top of the list.
  createEffect(
    on([query, filters, sort, group], () => {
      setSelectedKey(undefined);
      setAnchor(0);
      setCap(search.PAGE_SIZE);
      setTimeout(() => {
        const list = elementById(listId);
        if (list) list.scrollTop = 0;
      }, 0);
    }),
  );
  onMount(() => input.focus());

  const current = createMemo<Entry | undefined>(() => {
    const index = search.layoutIndexAt(layout(), selected());
    return index === undefined ? undefined : entries()[index];
  });

  const choose = (pos: number) => {
    const l = layout();
    if (pos >= l.count) {
      if (l.more > 0) setCap((c) => c + search.PAGE_SIZE);
      return;
    }
    const index = search.layoutIndexAt(l, pos);
    const id = index === undefined ? undefined : entries()[index]?.id;
    if (id === undefined) return;
    const ids = search.pushRecent(recentIds(), id, search.MAX_RECENT);
    saveList(kind, 'recent', ids);
    setRecentIds(ids);
    const text = query();
    if (text.trim() !== '') {
      const list = search.pushRecent(recentQueries(), text.trim(), search.MAX_RECENT);
      saveList(kind, 'queries', list);
      setRecentQueries(list);
    }
    props.onClose();
    props.onChoose(id);
  };

  const clearRecent = () => {
    saveList(kind, 'recent', []);
    saveList(kind, 'queries', []);
    setRecentIds([]);
    setRecentQueries([]);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.isComposing) return;
    const key = event.key;
    const menuEl = menuOf(event);
    if (menuEl) {
      // A date field keeps its arrow keys. `Tab` moves through the menu as usual.
      const inField = targetElement(event)?.tagName.toUpperCase() === 'INPUT';
      if (!inField && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key) && moveInMenu(event, menuEl)) {
        event.preventDefault();
      }
      return;
    }
    const selectable = search.layoutSelectable(layout());
    const here = selected();
    switch (key) {
      case 'ArrowDown':
      case 'ArrowUp':
        event.preventDefault();
        select(search.step(here, selectable, key === 'ArrowDown'), true);
        break;
      case 'PageDown':
      case 'PageUp':
        event.preventDefault();
        select(search.page(here, selectable, key === 'PageDown', PAGE_STEP), true);
        break;
      case 'Enter': {
        // A button keeps its own `Enter`.
        const onButton = targetElement(event)?.tagName.toUpperCase() === 'BUTTON';
        if (!onButton && selectable > 0) {
          event.preventDefault();
          choose(Math.min(here, selectable - 1));
        }
        break;
      }
    }
  };

  // A click on a part of the window that takes no input puts the focus back in the search
  // field, so that the keys work after a click anywhere. A text selection stays.
  const onClick = (event: MouseEvent) => {
    const interactive = !!targetElement(event)?.closest(
      'button, input, select, textarea, a, [role^="menuitem"], [data-menu]',
    );
    const selecting = !(window.getSelection()?.isCollapsed ?? true);
    if (!interactive && !selecting) input.focus();
  };

  // A click outside the open menu closes it. A click on its chip toggles it.
  const onMouseDown = (event: MouseEvent) => {
    if (props.menu() === undefined) return;
    const inside = !!targetElement(event)?.closest('[data-menu-root]');
    if (!inside) props.setMenu(undefined);
  };

  // The menu closes when the focus moves out of it, for example with `Tab` from the last field.
  const onFocusOut = (event: FocusEvent) => {
    const name = props.menu();
    if (name === undefined) return;
    const next = event.relatedTarget instanceof Element ? event.relatedTarget : null;
    if (!next) return;
    const same = next.closest('[data-menu-root]')?.id === rootId(kind, name);
    if (!same) props.setMenu(undefined);
  };

  const sortOptions: [string, string][] = search.kindSorts(kind).map((s) => [search.sortKey(s), search.sortLabel(s, kind)]);
  const groupOptions: [string, string][] = search
    .kindGroups(kind)
    .map((g) => [search.groupKey(g), search.groupLabel(g, kind)]);
  const columns = search.kindColumns(kind);
  const activeDescendant = () => {
    const count = search.layoutSelectable(layout());
    return count > 0 ? `${listId}-opt-${Math.min(selected(), count - 1)}` : undefined;
  };
  const hiddenNote = createMemo(() => search.hiddenWithoutRuns(entries(), hits(), filters(), now));

  const ctx: ChipContext = {
    kind,
    entries,
    hits,
    filters,
    setFilters,
    now,
    menu: props.menu,
    setMenu: props.setMenu,
  };

  // The blocks with their entries. A row whose entry is gone is left out.
  const blocks = createMemo(() =>
    layout().blocks.map((block) => ({
      label: block.label,
      total: block.rows.length,
      rows: block.rows.flatMap((row) => {
        const entry = entries()[row.index];
        return entry ? [{ row, entry }] : [];
      }),
    })),
  );

  const footerText = () => {
    if (props.loading && !hasEntries()) return 'Loading...';
    const { total, shown } = listing();
    const all = entries().length;
    let text =
      search.filtersIsEmpty(filters()) && query().trim() === ''
        ? `${fmt.count(all)} ${plural}`
        : `${fmt.count(total)} of ${fmt.count(all)} ${plural}`;
    if (shown < total) text += `, showing the first ${fmt.count(shown)}`;
    return text;
  };

  return (
    <div
      class="flex flex-col h-full min-h-0"
      onKeyDown={onKeyDown}
      onMouseDown={onMouseDown}
      onClick={onClick}
      onFocusOut={onFocusOut}
    >
      {/* ---- search field ---- */}
      <div class="flex items-center gap-3 h-14 shrink-0 px-4 border-b border-border focus-within:border-accent">
        <Icon kind="search" size={20} class="text-text-1" />
        <input
          id={inputId}
          ref={input}
          type="text"
          role="combobox"
          class="flex-1 min-w-0 bg-transparent outline-none text-lg placeholder:text-text-1"
          placeholder={`Search ${plural} by name, strategy, instrument or date`}
          aria-label={`Search ${plural}`}
          aria-expanded="true"
          aria-autocomplete="list"
          aria-controls={listId}
          aria-activedescendant={activeDescendant()}
          autocomplete="off"
          spellcheck={false}
          value={query()}
          onInput={(ev) => setQuery(ev.currentTarget.value)}
        />
        <Show when={query() !== ''}>
          <button
            type="button"
            class="inline-flex items-center justify-center h-6 w-6 rounded-sm text-text-1 hover:bg-bg-hover hover:text-text-0"
            aria-label="Clear the search text"
            title="Clear the search text"
            onClick={() => {
              setQuery('');
              input.focus();
            }}
          >
            <Icon kind="close" size={14} />
          </button>
        </Show>
        <kbd class="text-2xs border border-glass-border bg-glass-2 rounded-xs px-1.5 py-0.5 text-text-1">Esc</kbd>
      </div>

      {/* ---- filters, sort and group ---- */}
      <div class="relative z-20 flex flex-wrap items-center gap-1.5 shrink-0 px-4 py-2 border-b border-border bg-bg-1">
        <For each={[...search.kindFacets(kind)]}>{(facet) => <FacetChip ctx={ctx} facet={facet} />}</For>
        <DateChip ctx={ctx} />
        <div class="flex-1" />
        <PickChip
          ctx={ctx}
          name="sort"
          prefix="Sort"
          icon="arrow-down"
          label={search.sortLabel(sort(), kind)}
          options={sortOptions}
          current={search.sortKey(sort())}
          onPick={(key) => {
            const value = search.parseSort(kind, key);
            if (value) {
              storage.set(storageKey(kind, 'sort'), search.sortKey(value));
              setSort(value);
            }
          }}
        />
        <PickChip
          ctx={ctx}
          name="group"
          prefix="Group"
          icon="layers"
          label={search.groupLabel(group(), kind)}
          options={groupOptions}
          current={search.groupKey(group())}
          onPick={(key) => {
            const value = search.parseGroup(kind, key);
            if (value) {
              storage.set(storageKey(kind, 'group'), search.groupKey(value));
              setGroup(value);
            }
          }}
        />
      </div>

      {/* ---- recent searches ---- */}
      <Show when={showRecent() && (recentQueries().length > 0 || recentIds().length > 0)}>
        <div class="flex items-center gap-1.5 shrink-0 min-h-8 px-4 py-1 border-b border-border text-xs text-text-1">
          <span class="shrink-0">Recent searches</span>
          <div class="flex flex-wrap items-center gap-1 min-w-0 flex-1">
            <Show when={recentQueries().length > 0} fallback={<span>none yet</span>}>
              <For each={recentQueries().slice(0, 5)}>
                {(text) => (
                  <button
                    type="button"
                    class="max-w-[12rem] truncate px-1.5 h-5 rounded-xs border border-border text-text-0 hover:bg-bg-hover"
                    onClick={() => {
                      setQuery(text);
                      input.focus();
                    }}
                  >
                    {text}
                  </button>
                )}
              </For>
            </Show>
          </div>
          <button
            type="button"
            class="shrink-0 px-1.5 h-5 rounded-xs text-text-1 hover:bg-bg-hover hover:text-text-0"
            title="Forget the recent items and the recent searches"
            onClick={clearRecent}
          >
            Clear recent
          </button>
        </div>
      </Show>
      <Show when={hasEntries() && props.error !== undefined}>
        <p class="flex items-center gap-2 shrink-0 px-4 py-1 border-b border-border text-xs text-danger-text">
          <span class="flex-1 min-w-0 truncate">{`The ${plural} may be out of date. ${props.error ?? ''}`}</span>
          <Show when={props.onRetry}>
            <button
              type="button"
              class="shrink-0 px-1.5 h-5 rounded-xs border border-border text-text-0 hover:bg-bg-hover"
              onClick={() => props.onRetry?.()}
            >
              Try again
            </button>
          </Show>
        </p>
      </Show>
      <Show when={hiddenNote() > 0}>
        <p class="shrink-0 px-4 py-1 border-b border-border text-xs text-warn">
          {`${hiddenNote()} without runs ${hiddenNote() === 1 ? 'is' : 'are'} hidden by the run filters (instrument, timeframe and date).`}
        </p>
      </Show>

      {/* ---- results and preview ---- */}
      <div class="flex flex-1 min-h-0">
        <div class="flex flex-col flex-1 min-w-0">
          <Show when={layout().count > 0}>
            <div
              class="flex items-center gap-3 h-6 shrink-0 pl-4 pr-6 text-2xs uppercase tracking-wide font-semibold text-text-1 border-b border-border"
              aria-hidden="true"
            >
              <span class="w-4" />
              <span class="flex-1">Name</span>
              <span class="flex tabular-nums">
                <Index each={columns}>
                  {(label, i) => (
                    <span class={`${COLUMN_WIDTHS[i]} ${i === 0 ? '' : 'hidden sm:block'} text-right`}>{label()}</span>
                  )}
                </Index>
              </span>
            </div>
          </Show>
          <div
            id={listId}
            role="listbox"
            aria-label={`${search.kindSingular(kind)} results`}
            aria-busy={props.loading}
            class="flex-1 min-h-0 overflow-y-auto"
            style="scrollbar-gutter: stable"
            onMouseDown={(ev) => ev.preventDefault()}
          >
            <Switch>
              <Match when={props.loading && !hasEntries()}>
                <ResultsSkeleton />
              </Match>
              <Match when={!hasEntries() && props.error !== undefined}>
                <Empty icon="alert" title={`Cannot load the ${plural}`} hint={props.error ?? ''}>
                  <Show when={props.onRetry}>
                    <button
                      type="button"
                      class="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-sm border border-accent text-text-0 hover:bg-bg-hover"
                      onClick={() => props.onRetry?.()}
                    >
                      <Icon kind="refresh" size={13} />
                      Try again
                    </button>
                  </Show>
                </Empty>
              </Match>
              <Match when={!hasEntries()}>
                <Empty icon="database" title={props.emptyTitle} hint={props.emptyHint} />
              </Match>
              <Match when={layout().count === 0}>
                {/* The list is empty for many queries, and the text must follow the query. */}
                <Empty
                  icon="search"
                  title={
                    query().trim() !== ''
                      ? `No ${plural} match "${query().trim()}"`
                      : !search.filtersIsEmpty(filters())
                        ? `No ${plural} match the filters`
                        : `No ${plural} to show`
                  }
                  hint={
                    !search.filtersIsEmpty(filters())
                      ? 'Remove a filter or change the text to see more results.'
                      : 'Check the spelling or use fewer words.'
                  }
                >
                  <Show when={!search.filtersIsEmpty(filters())}>
                    <button
                      type="button"
                      class="inline-flex items-center h-7 px-2.5 rounded-sm border border-accent text-text-0 hover:bg-bg-hover"
                      onClick={() => setFilters(search.emptyFilters())}
                    >
                      Clear filters
                    </button>
                  </Show>
                  <Show when={query().trim() !== ''}>
                    <button
                      type="button"
                      class="inline-flex items-center h-7 px-2.5 rounded-sm border border-border text-text-0 hover:bg-bg-hover"
                      onClick={() => setQuery('')}
                    >
                      Clear search text
                    </button>
                  </Show>
                </Empty>
              </Match>
              <Match when={true}>
                <For each={blocks()}>
                  {(block) => (
                    <div role="group" aria-label={block.label ?? 'Results'}>
                      <Show when={block.label}>
                        {(label) => (
                          <div
                            class="sticky top-0 z-10 flex items-center justify-between h-7 px-4 bg-bg-1 border-b border-border text-2xs uppercase tracking-wide font-semibold text-text-1"
                            aria-hidden="true"
                          >
                            <span>{label()}</span>
                            <span class="tabular-nums">{block.total}</span>
                          </div>
                        )}
                      </Show>
                      <For each={block.rows}>
                        {(item) => (
                          <ResultRow
                            entry={item.entry}
                            row={item.row}
                            selected={selected}
                            listId={listId}
                            onPick={choose}
                            onHover={select}
                          />
                        )}
                      </For>
                    </div>
                  )}
                </For>
                <Show when={layout().more > 0}>
                  <div
                    id={`${listId}-opt-${layout().count}`}
                    role="option"
                    aria-selected={selected() === layout().count}
                    class={`search-option flex items-center justify-center gap-2 h-10 cursor-pointer text-text-1 ${
                      selected() === layout().count ? 'row-selected' : 'hover:bg-glass-2'
                    }`}
                    onMouseMove={() => {
                      if (untrack(selected) !== layout().count) select(layout().count, false);
                    }}
                    onClick={() => choose(layout().count)}
                  >
                    <Icon kind="chevron-down" size={14} />
                    {`Show ${Math.min(layout().more, search.PAGE_SIZE)} more`}
                    <span class="text-xs">{`(${fmt.count(layout().more)} hidden)`}</span>
                  </div>
                </Show>
              </Match>
            </Switch>
          </div>
        </div>
        <aside
          class="hidden min-[900px]:flex flex-col w-(--search-preview-w) shrink-0 border-l border-border bg-bg-1 overflow-y-auto"
          aria-label="Preview"
        >
          <Show
            when={current()}
            keyed
            fallback={<p class="m-auto px-6 text-center text-text-1">Select a result to see its details.</p>}
          >
            {(entry) => <Preview entry={entry} columns={columns} />}
          </Show>
        </aside>
      </div>

      {/* ---- footer ---- */}
      <footer class="flex items-center justify-between gap-3 h-8 shrink-0 px-4 border-t border-border bg-bg-1 text-xs text-text-1">
        <div class="flex items-center gap-3 min-w-0">
          <Hint keys="↑ ↓" text="Move" />
          <Hint keys="Enter" text="Open" />
          <span class="hidden sm:contents">
            <Hint keys="Esc" text="Close" />
          </span>
        </div>
        <div role="status" aria-live="polite" class="tabular-nums truncate">
          {footerText()}
        </div>
      </footer>
    </div>
  );
}

// ---- results ----

/** Text with the matched characters marked. */
function Highlight(props: { text: string; positions: readonly number[] }) {
  return (
    <Show when={props.positions.length > 0} fallback={props.text}>
      <For each={search.segments(props.text, props.positions)}>
        {([piece, matched]) =>
          matched ? <mark class="bg-transparent text-brand-2-text font-semibold">{piece}</mark> : piece
        }
      </For>
    </Show>
  );
}

/** Round mark that shows the health of an item. */
function MarkDot(props: { mark: Mark }) {
  const tone = () => {
    switch (props.mark) {
      case 'good':
        return 'bg-brand-2';
      case 'bad':
        return 'bg-loss';
      case 'active':
        return 'border-2 border-brand-2 mark-live';
      case 'idle':
        return 'border border-text-1';
      case 'warn':
        return 'bg-warn';
    }
  };
  return <span class={`inline-block h-2 w-2 rounded-pill ${tone()}`} aria-hidden="true" />;
}

function ResultRow(props: {
  entry: Entry;
  row: Row;
  selected: Accessor<number>;
  listId: string;
  onPick: (pos: number) => void;
  onHover: (pos: number, scroll: boolean) => void;
}) {
  const pos = props.row.pos;
  return (
    <div
      id={`${props.listId}-opt-${pos}`}
      role="option"
      aria-selected={props.selected() === pos}
      class={`search-option flex items-center gap-3 h-(--search-row-h) pl-4 pr-3 cursor-pointer border-b border-border/40 ${
        props.selected() === pos ? 'row-selected' : 'hover:bg-glass-2'
      }`}
      onMouseMove={() => {
        if (untrack(props.selected) !== pos) props.onHover(pos, false);
      }}
      onClick={() => props.onPick(pos)}
    >
      <span class="flex justify-center w-4 shrink-0" title={props.entry.statusText}>
        <MarkDot mark={props.entry.mark} />
        <span class="sr-only">{props.entry.statusText}</span>
      </span>
      <div class="min-w-0 flex-1">
        <div class="truncate text-md leading-5">
          <Highlight text={props.entry.title} positions={props.row.titlePos} />
        </div>
        <div class="truncate text-xs text-text-1">
          <Highlight text={props.entry.subtitle} positions={props.row.subPos} />
        </div>
      </div>
      <div class="flex flex-col items-end gap-0.5 shrink-0">
        <div class="flex text-sm tabular-nums">
          <Index each={props.entry.cells}>
            {(cell, i) => (
              <span class={`${COLUMN_WIDTHS[i]} ${i === 0 ? '' : 'hidden sm:block'} text-right ${polarityClass(cell())}`}>
                {cell().text}
              </span>
            )}
          </Index>
        </div>
        <span class="hidden md:block text-xs text-text-1">{props.entry.when}</span>
      </div>
    </div>
  );
}

const SKELETON_WIDTHS = ['w-2/5', 'w-1/2', 'w-1/3', 'w-3/5'] as const;

function ResultsSkeleton() {
  return (
    <div class="flex flex-col" aria-hidden="true">
      <For each={Array.from({ length: 8 }, (_, i) => i)}>
        {(i) => (
          <div class="flex items-center gap-3 h-(--search-row-h) pl-4 pr-6 border-b border-border/40">
            <span class="skeleton h-2 w-2 rounded-pill" />
            <div class="flex-1 flex flex-col gap-1.5">
              <span class={`skeleton h-3 ${SKELETON_WIDTHS[i % 4]}`} />
              <span class="skeleton h-2.5 w-1/4" />
            </div>
            <span class="skeleton h-3 w-32" />
          </div>
        )}
      </For>
    </div>
  );
}

function Empty(props: { icon: IconKind; title: string; hint: string; children?: JSX.Element }) {
  return (
    <div class="flex flex-col items-center justify-center gap-2 h-full px-8 text-center">
      <span class="inline-flex items-center justify-center h-10 w-10 rounded-pill border border-border bg-glass-2 text-text-1">
        <Icon kind={props.icon} size={20} />
      </span>
      <p class="text-md font-semibold">{props.title}</p>
      <p class="max-w-sm text-text-1">{props.hint}</p>
      <div class="flex items-center gap-2 mt-1">{props.children}</div>
    </div>
  );
}

function Hint(props: { keys: string; text: string }) {
  return (
    <span class="inline-flex items-center gap-1.5 whitespace-nowrap">
      <kbd class="border border-glass-border bg-glass-2 rounded-xs px-1 text-2xs text-text-0">{props.keys}</kbd>
      {props.text}
    </span>
  );
}

function Preview(props: { entry: Entry; columns: readonly [string, string, string] }) {
  const entry = props.entry;
  const noteClass =
    entry.issue || entry.mark === 'bad'
      ? 'border border-danger rounded-sm px-2.5 py-2 text-danger-text break-words'
      : 'text-text-1 break-words';
  return (
    <div class="flex flex-col gap-3 p-4">
      <div class="flex flex-col gap-1.5">
        <div class="flex items-start justify-between gap-2">
          <h3 class="text-md font-semibold break-words min-w-0">{entry.title}</h3>
          <Badge tone={markTone(entry.mark)} class="shrink-0">
            {entry.statusText.toUpperCase()}
          </Badge>
        </div>
        <p class="text-xs text-text-1 break-words">{entry.subtitle}</p>
      </div>
      <div class="grid grid-cols-3 gap-1.5">
        <For each={entry.cells}>
          {(cell, i) => (
            <div class="flex flex-col gap-0.5 px-2 py-1.5 rounded-sm border border-border border-l-glass-border bg-glass-2">
              <span class="text-2xs uppercase tracking-wide text-text-1">{props.columns[i()]}</span>
              <span class={`text-md font-semibold tabular-nums ${polarityClass(cell)}`}>{cell.text}</span>
            </div>
          )}
        </For>
      </div>
      <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-xs">
        <For each={entry.facts}>
          {([label, value]) => (
            <>
              <dt class="text-text-1">{label}</dt>
              <dd class="break-words tabular-nums">{value}</dd>
            </>
          )}
        </For>
      </dl>
      <Show when={entry.note}>{(note) => <p class={noteClass}>{note()}</p>}</Show>
      <p class="text-xs text-text-1">
        <kbd class="border border-glass-border bg-glass-2 rounded-xs px-1 text-2xs text-text-0">Enter</kbd>
        {' opens this item.'}
      </p>
    </div>
  );
}

// ---- chips and menus ----

const CHIP_BASE = 'inline-flex items-stretch h-7 rounded-sm border text-sm';
const CHIP_IDLE = 'border-border text-text-1 hover:bg-bg-hover hover:text-text-0';
const CHIP_ACTIVE = 'border-accent bg-accent-soft text-text-0';

interface ChipProps {
  ctx: ChipContext;
  /** Name of the menu, for element ids. Only one menu is open at a time. */
  name: string;
  label: string;
  active: boolean;
  /** Open the menu to the left of the chip. */
  right?: boolean;
  icon?: IconKind;
  /** Clears the filter of the chip. The chip shows a clear button while it is active. */
  onClear?: () => void;
  children: JSX.Element;
}

/** A chip with a menu. The chip opens `children` below it. Only one menu is open at a time. */
function Chip(props: ChipProps) {
  const isOpen = () => props.ctx.menu() === props.name;
  return (
    <div class="relative inline-flex" data-menu-root="" id={rootId(props.ctx.kind, props.name)}>
      <div class={`${CHIP_BASE} ${props.active ? CHIP_ACTIVE : CHIP_IDLE}`}>
        <button
          id={chipId(props.ctx.kind, props.name)}
          type="button"
          class="inline-flex items-center gap-1.5 pl-2 pr-1.5 rounded-sm"
          aria-haspopup="menu"
          aria-expanded={isOpen()}
          onClick={() => props.ctx.setMenu(isOpen() ? undefined : props.name)}
        >
          <Show when={props.icon}>{(icon) => <Icon kind={icon()} size={13} />}</Show>
          <span class="truncate max-w-[11rem]">{props.label}</span>
          <Icon kind="chevron-down" size={12} />
        </button>
        <Show when={props.onClear && props.active}>
          <button
            type="button"
            class="inline-flex items-center justify-center w-5 rounded-sm text-text-1 hover:text-text-0"
            aria-label={`Clear ${props.label}`}
            title="Clear this filter"
            onClick={() => props.onClear?.()}
          >
            <Icon kind="close" size={12} />
          </button>
        </Show>
      </div>
      <Show when={isOpen()}>
        <ChipMenu label={props.label} right={props.right}>
          {props.children}
        </ChipMenu>
      </Show>
    </div>
  );
}

/** The open menu of a chip. It takes the focus on its first checked item, or its first item. */
function ChipMenu(props: { label: string; right?: boolean; children: JSX.Element }) {
  let el!: HTMLDivElement;
  onMount(() => focusFirstItem(el));
  return (
    <div
      ref={el}
      data-menu=""
      role="menu"
      aria-label={props.label}
      class={`absolute top-full ${
        props.right ? 'right-0' : 'left-0'
      } mt-1 z-30 min-w-56 max-w-[min(22rem,90vw)] max-h-80 overflow-y-auto p-1 bg-bg-2 border border-glass-border rounded-md shadow-pop`}
    >
      {props.children}
    </div>
  );
}

/** One item of a menu. A radio item picks one value. A check item toggles a value. */
function MenuRow(props: {
  label: string;
  value: string;
  checked: boolean;
  radio: boolean;
  count?: number;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      role={props.radio ? 'menuitemradio' : 'menuitemcheckbox'}
      aria-checked={props.checked}
      data-value={props.value}
      class="flex w-full items-center gap-2 h-7 px-2 rounded-sm text-left text-sm hover:bg-bg-hover focus-visible:bg-bg-hover"
      onClick={() => props.onPick()}
    >
      <span class="flex justify-center w-3.5 shrink-0 text-brand-2-text">
        <Show when={props.checked}>
          <Icon kind="check" size={13} />
        </Show>
      </span>
      <span class="flex-1 truncate">{props.label}</span>
      <Show when={props.count !== undefined}>
        <span class={`text-xs tabular-nums ${props.count === 0 ? 'text-text-1/60' : 'text-text-1'}`}>
          {fmt.count(props.count ?? 0)}
        </span>
      </Show>
    </button>
  );
}

function MenuTitle(props: { text: string }) {
  return (
    <div class="px-2 pt-1 pb-0.5 text-2xs uppercase tracking-wide font-semibold text-text-1">{props.text}</div>
  );
}

/** The chip and the menu of one facet. */
function FacetChip(props: { ctx: ChipContext; facet: Facet }) {
  const label = () => {
    const values = [...search.filterValues(props.ctx.filters(), props.facet)].sort();
    const name = search.facetLabel(props.facet);
    if (values.length === 0) return name;
    if (values.length === 1) return `${name}: ${search.valueLabel(props.facet, values[0])}`;
    return `${name}: ${values.length} selected`;
  };
  const active = () => search.filterValues(props.ctx.filters(), props.facet).size > 0;
  return (
    <Chip
      ctx={props.ctx}
      name={`facet:${search.facetKey(props.facet)}`}
      label={label()}
      active={active()}
      onClear={() => props.ctx.setFilters((f) => search.clearFacet(f, props.facet))}
    >
      <MenuTitle text={`Filter by ${search.facetLabel(props.facet).toLowerCase()}`} />
      <FacetRows ctx={props.ctx} facet={props.facet} />
    </Chip>
  );
}

/** The values of a facet. They are counted only while the menu is open. */
function FacetRows(props: { ctx: ChipContext; facet: Facet }) {
  const { ctx } = props;
  const options = createMemo(() =>
    search.facetOptions(ctx.entries(), ctx.hits(), ctx.filters(), props.facet, ctx.now),
  );
  return (
    <Show when={options().length > 0} fallback={<p class="px-2 py-2 text-xs text-text-1">No values to choose.</p>}>
      <For each={options()}>
        {(option) => (
          <MenuRow
            label={option.label}
            value={option.value}
            checked={option.selected}
            radio={false}
            count={option.count}
            onPick={() => {
              ctx.setFilters((f) => search.toggleFilter(f, props.facet, option.value));
              refocusValue(option.value);
            }}
          />
        )}
      </For>
    </Show>
  );
}

const DATE_PRESETS: readonly search.DateFilter[] = [
  { type: 'all' },
  { type: 'today' },
  { type: 'last7' },
  { type: 'last30' },
];

/** The chip and the menu of the date filter: presets and a custom range. */
function DateChip(props: { ctx: ChipContext }) {
  const { ctx } = props;
  const title = ctx.kind === 'runs' ? 'Date' : 'Last run';
  const label = () => {
    const date = ctx.filters().date;
    return search.dateFilterIsAll(date) ? title : `${title}: ${search.dateFilterLabel(date)}`;
  };
  const active = () => !search.dateFilterIsAll(ctx.filters().date);
  const customValue = (from: boolean): string => {
    const date = ctx.filters().date;
    if (date.type !== 'custom') return '';
    const value = from ? date.from : date.to;
    return value === undefined ? '' : fmt.date(value);
  };
  const setCustom = (from: boolean, text: string) => {
    const parsed = fmt.parseDateInput(text);
    ctx.setFilters((f) => {
      let a: number | undefined;
      let b: number | undefined;
      if (f.date.type === 'custom') {
        a = f.date.from;
        b = f.date.to;
      }
      if (from) a = parsed;
      else b = parsed;
      return { ...f, date: { type: 'custom', from: a, to: b } };
    });
  };
  return (
    <Chip
      ctx={ctx}
      name="date"
      label={label()}
      active={active()}
      onClear={() => ctx.setFilters((f) => ({ ...f, date: search.DATE_ALL }))}
    >
      <MenuTitle text={ctx.kind === 'runs' ? 'Created' : 'Date of the last run'} />
      <DateRows ctx={ctx} />
      <div class="mt-1 pt-1 border-t border-border">
        <MenuTitle text="Custom range (UTC)" />
        <div class="grid grid-cols-2 gap-2 px-2 pb-1.5">
          <label class="flex flex-col gap-0.5 text-2xs text-text-1">
            From
            <input
              type="date"
              class="field-input"
              value={customValue(true)}
              onChange={(ev) => setCustom(true, ev.currentTarget.value)}
            />
          </label>
          <label class="flex flex-col gap-0.5 text-2xs text-text-1">
            To
            <input
              type="date"
              class="field-input"
              value={customValue(false)}
              onChange={(ev) => setCustom(false, ev.currentTarget.value)}
            />
          </label>
        </div>
      </div>
    </Chip>
  );
}

/** The date presets with their counts. They are counted only while the menu is open. */
function DateRows(props: { ctx: ChipContext }) {
  const { ctx } = props;
  const rows = createMemo(() => {
    const counts = search.dateCounts(ctx.entries(), ctx.hits(), ctx.filters(), ctx.now);
    const date = ctx.filters().date;
    return DATE_PRESETS.map((preset, i) => ({
      preset,
      count: counts[i],
      name: search.dateFilterLabel(preset),
      checked: preset.type === 'all' ? search.dateFilterIsAll(date) : date.type === preset.type,
    }));
  });
  return (
    <For each={rows()}>
      {(row) => (
        <MenuRow
          label={row.name}
          value={row.name}
          checked={row.checked}
          radio={true}
          count={row.count}
          onPick={() => {
            ctx.setFilters((f) => ({ ...f, date: row.preset }));
            ctx.setMenu(undefined);
            focusId(chipId(ctx.kind, 'date'));
          }}
        />
      )}
    </For>
  );
}

/** A chip with a menu of single choices. The sort and the group menus use it. */
function PickChip(props: {
  ctx: ChipContext;
  name: string;
  prefix: string;
  icon: IconKind;
  label: string;
  options: readonly [string, string][];
  current: string;
  onPick: (key: string) => void;
}) {
  return (
    <Chip
      ctx={props.ctx}
      name={props.name}
      label={`${props.prefix}: ${props.label}`}
      active={false}
      right
      icon={props.icon}
    >
      <MenuTitle text={props.prefix} />
      <For each={props.options}>
        {([key, text]) => (
          <MenuRow
            label={text}
            value={key}
            checked={props.current === key}
            radio={true}
            onPick={() => {
              props.onPick(key);
              props.ctx.setMenu(undefined);
              focusId(chipId(props.ctx.kind, props.name));
            }}
          />
        )}
      </For>
    </Chip>
  );
}
