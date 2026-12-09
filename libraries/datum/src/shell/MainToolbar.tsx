import { For, type JSX, Show, createEffect, createSignal, on, onCleanup, onMount } from "solid-js";
import { ActionButton } from "../ui/ActionButton";
import { Icon } from "../ui/Icon";
import { type MenuItem, Mnemonic, closeMenu, openMenu } from "../ui/Menu";
import { tip } from "../ui/Tooltip";
import type { ToolWindowButton } from "./types";

export interface MenuBarEntry {
  label: string;
  /** Letter underlined in the bar; Alt+<letter> opens the menu. */
  mnemonic: string;
  items: MenuItem[];
}

export interface MainToolbarProps {
  /** Menu bar entries (File Edit View ...): the bar replaces the hamburger while it is open. */
  menu?: MenuBarEntry[];
  /** Gear (Settings) menu. */
  gearMenu?: MenuItem[];
  /** Tool window buttons, centered. */
  toolWindows?: ToolWindowButton[];
  /** Items of the "..." More Tool Windows menu. */
  moreToolWindows?: MenuItem[];
  onToggleToolWindow?: (id: string) => void;
  /** Search Everywhere button: the action id takes its tooltip and shortcut from the registry. */
  searchAction?: string;
  onSearch?: () => void;
  /** Extra buttons right of the search button (the app puts the MCP toggle here). */
  rightActions?: JSX.Element;
  /** The menu bar is expanded (controlled); omit for an uncontrolled bar that starts collapsed. */
  menuBarOpen?: boolean;
  onMenuBarOpenChange?: (open: boolean) => void;
  /** Window controls of a frameless desktop window; drawn only when one of the callbacks is given. */
  windowControls?: boolean;
  maximized?: boolean;
  onMinimize?: () => void;
  onToggleMaximize?: () => void;
  onClose?: () => void;
}

/** A dialog or full-window popup is open: the main menu must not open over it. */
const isModalOpen = (): boolean =>
  document.body.classList.contains("dg-modal-open") || !!document.querySelector(".dg-dialog-overlay, .dgn-backdrop, .dgc-h-backdrop");

/** 43px Islands main toolbar: hamburger / inline menu bar, tool-window buttons (centered), search, gear, window controls. */
export function MainToolbar(props: MainToolbarProps): JSX.Element {
  const [openLocal, setOpenLocal] = createSignal(false);
  const menu = () => props.menu ?? [];
  const barOpen = () => props.menuBarOpen ?? openLocal();
  const setBarOpen = (v: boolean) => {
    setOpenLocal(v);
    props.onMenuBarOpenChange?.(v);
  };
  const [openIdx, setOpenIdx] = createSignal(-1);
  const barItems: HTMLElement[] = [];
  let gearBtn!: HTMLButtonElement;
  let moreBtn!: HTMLButtonElement;

  /** Menu to drop down when the bar opens (Alt+letter); the hamburger opens File. */
  let pendingIdx = 0;

  /** `preselect`: highlight the first item, as when the bar is driven from the keyboard (DataGrip does it on hamburger open too). */
  const showMenu = (i: number, preselect = false) => {
    const n = menu().length;
    if (!n) return;
    const idx = (i + n) % n;
    const el = barItems[idx];
    if (!el) return;
    setOpenIdx(idx);
    openMenu(menu()[idx].items, {
      anchor: el,
      variant: "bar",
      gap: 4,
      selected: preselect ? "first" : undefined,
      onClose: () => {
        // Closed for real (not replaced by a neighbour menu): the bar collapses back to the hamburger.
        if (openIdx() === idx) {
          setOpenIdx(-1);
          setBarOpen(false);
        }
      },
      onHorizontal: (d) => showMenu(idx + d, true),
    });
  };

  // Opening the bar (hamburger, Alt+letter) drops down File.
  createEffect(
    on(
      barOpen,
      (open) => {
        if (open && isModalOpen()) {
          setBarOpen(false);
        } else if (open) {
          if (openIdx() < 0) {
            const i = pendingIdx;
            pendingIdx = 0;
            queueMicrotask(() => showMenu(i, true));
          }
        } else if (openIdx() >= 0) {
          setOpenIdx(-1);
          closeMenu();
        }
      },
      { defer: true },
    ),
  );

  // Alt+<letter> opens that menu of the bar (File Edit View Navigate Run Window Help), expanding the bar when needed.
  onMount(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || !e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.isComposing) return;
      const m = /^Key([A-Z])$/.exec(e.code)?.[1];
      const idx = m ? menu().findIndex((x) => x.mnemonic === m) : -1;
      if (idx < 0) return;
      e.preventDefault();
      if (isModalOpen()) return; // the menu (z 2100) would open above the dialog overlay (z 2000)
      if (barOpen()) showMenu(idx, true);
      else {
        pendingIdx = idx;
        setBarOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    onCleanup(() => window.removeEventListener("keydown", onKey));
  });

  const hasControls = () => props.windowControls ?? !!(props.onMinimize || props.onToggleMaximize || props.onClose);

  return (
    <header class="dg-main-toolbar">
      <div class="dg-toolbar-left">
        <Show
          when={barOpen()}
          fallback={
            <ActionButton
              icon="menu@20x20"
              iconSize={20}
              size={30}
              title="Main Menu"
              shortcut="Alt+\\"
              class="dg-toolbar-btn"
              onClick={() => setBarOpen(true)}
            />
          }
        >
          <nav class="dg-menubar">
            <For each={menu()}>
              {(m, i) => (
                <span
                  class="dg-menubar-item"
                  classList={{ "dg-active": openIdx() === i() }}
                  ref={(el) => (barItems[i()] = el)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    if (openIdx() === i()) setBarOpen(false);
                    else showMenu(i());
                  }}
                  onMouseEnter={() => {
                    if (openIdx() >= 0 && openIdx() !== i()) showMenu(i());
                  }}
                >
                  <Mnemonic label={m.label} letter={m.mnemonic} />
                </span>
              )}
            </For>
          </nav>
        </Show>
      </div>

      <div class="dg-toolbar-center">
        <For each={props.toolWindows ?? []}>
          {(t) => (
            <button
              type="button"
              class="dg-toolwindow-button"
              classList={{ "dg-selected": !!t.visible }}
              tabindex={-1}
              {...tip(t.title, t.shortcut)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => props.onToggleToolWindow?.(t.id)}
            >
              <Icon name={t.icon} size={20} />
            </button>
          )}
        </For>
        <Show when={props.moreToolWindows}>
          <button
            type="button"
            class="dg-toolwindow-button"
            tabindex={-1}
            ref={moreBtn}
            {...tip("More Tool Windows")}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => openMenu(props.moreToolWindows!, { anchor: moreBtn, gap: 4 })}
          >
            <Icon name="more-horizontal" size={20} />
          </button>
        </Show>
      </div>

      <div class="dg-toolbar-right">
        <ActionButton
          icon="search@20x20"
          iconSize={20}
          size={30}
          action={props.searchAction}
          title="Search Everywhere"
          class="dg-toolbar-btn"
          onClick={() => props.onSearch?.()}
        />
        {props.rightActions}
        <Show when={props.gearMenu}>
          <ActionButton
            icon="settings@20x20"
            iconSize={20}
            size={30}
            title="IDE and Project Settings"
            class="dg-toolbar-btn"
            ref={(el) => (gearBtn = el)}
            onClick={() => openMenu(props.gearMenu!, { anchor: gearBtn })}
          />
        </Show>
        <Show when={hasControls()}>
          <div class="dg-window-controls">
            <button type="button" class="dg-window-btn" aria-label="Minimize" onClick={() => props.onMinimize?.()}>
              <Icon name="window-minimize" />
            </button>
            <button type="button" class="dg-window-btn" aria-label="Maximize" onClick={() => props.onToggleMaximize?.()}>
              <Icon name={props.maximized ? "window-restore" : "window-maximize"} />
            </button>
            <button type="button" class="dg-window-btn dg-window-close" aria-label="Close" onClick={() => props.onClose?.()}>
              <Icon name="window-close" />
            </button>
          </div>
        </Show>
      </div>
    </header>
  );
}
