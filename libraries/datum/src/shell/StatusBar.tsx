import { For, Show, type JSX } from "solid-js";
import { Icon } from "../ui/Icon";
import { openMenu } from "../ui/Menu";
import { unreadNotificationCount } from "../ui/Notification";
import { tip } from "../ui/Tooltip";

export interface StatusCrumb {
  label: string;
  /** Icon name from src/assets/icons. */
  icon?: string;
  onClick?: () => void;
}

export interface StatusTask {
  title: string;
  /** 0..1; omitted = indeterminate. */
  progress?: number;
  onCancel?: () => void;
}

/** Caret / selection position. `chars` and `breaks` describe a selection (`1:19 (5 chars, 2 line breaks)`). */
export interface StatusPosition {
  line: number;
  col: number;
  chars?: number;
  breaks?: number;
}

export interface StatusBarProps {
  /** Breadcrumbs, left. */
  path?: StatusCrumb[];
  /** Background tasks; the first one is shown, the others are listed behind `+n`. */
  tasks?: StatusTask[];
  /** Aggregate of a grid selection ("Sum: 42"); the widget opens the `aggregators` list. */
  aggregator?: string | null;
  aggregators?: string[];
  aggregatorChoice?: string;
  onAggregatorChange?: (name: string) => void;
  /** "Tx: Manual" etc.; "Tx: Auto" (or empty) shows nothing. */
  txMode?: string | null;
  position?: StatusPosition | null;
  lineSeparator?: string | null;
  encoding?: string | null;
  indent?: string | null;
  /** `null` = no widget, true = locked icon, false = dimmed icon. */
  readOnly?: boolean | null;
  /** Extra widgets right of the editor ones, left of the bell (the app plugs the MCP server widget in here). */
  widgets?: JSX.Element;
  /** Unread notifications; defaults to the library's notification history. */
  unreadNotifications?: number;
  /** The notifications tool window is open: the bell shows no dot. */
  notificationsOpen?: boolean;
  onNotificationsClick?: () => void;
}

/** 34px status bar on the window background: breadcrumbs left, operative widgets right. */
export function StatusBar(props: StatusBarProps): JSX.Element {
  const tasks = () => props.tasks ?? [];
  const unread = () => props.unreadNotifications ?? unreadNotificationCount();
  const breaks = (p: StatusPosition) => (p.breaks ? `, ${p.breaks} line break${p.breaks === 1 ? "" : "s"}` : "");
  return (
    <footer class="dg-statusbar">
      <nav class="dg-status-path">
        <For each={props.path ?? []}>
          {(c, i) => (
            <>
              <Show when={i() > 0}>
                <Icon name="chevron-right" class="dg-status-sep" />
              </Show>
              <span class="dg-status-crumb" classList={{ "dg-clickable": !!c.onClick }} onClick={() => c.onClick?.()}>
                <Show when={c.icon}>
                  <Icon name={c.icon} />
                </Show>
                {c.label}
              </span>
            </>
          )}
        </For>
      </nav>
      <div class="dg-status-right">
        <Show when={tasks()[0]}>
          {(t) => (
            <span class="dg-status-widget dg-status-task">
              <span>{t().title}</span>
              <span class="dg-progress">
                <span class="dg-progress-bar" classList={{ "dg-indeterminate": t().progress === undefined }} style={{ width: (t().progress ?? 0.3) * 100 + "%" }} />
              </span>
              <Show when={t().onCancel}>
                <span class="dg-status-cancel" title="Cancel" onClick={() => t().onCancel!()}>
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                    <circle cx="8" cy="8" r="6.5" fill="currentColor" opacity="0.55" />
                    <path d="M5.8 5.8l4.4 4.4M10.2 5.8l-4.4 4.4" stroke="var(--dg-statusbar-bg)" stroke-width="1.4" stroke-linecap="round" />
                  </svg>
                </span>
              </Show>
              <Show when={tasks().length > 1}>
                <span
                  class="dg-status-more"
                  title="Show all background tasks"
                  onClick={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    openMenu(
                      tasks().map((x) => ({ label: x.title, enabled: false })),
                      { x: r.left, y: r.top - 4, compact: true, title: "Background Tasks" },
                    );
                  }}
                >
                  +{tasks().length - 1}
                </span>
              </Show>
            </span>
          )}
        </Show>
        <Show when={props.aggregator}>
          {(a) => (
            <span
              class="dg-status-widget dg-clickable"
              title="Aggregator"
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                openMenu(
                  (props.aggregators ?? []).map((x) => ({ label: x, checked: props.aggregatorChoice === x, run: () => props.onAggregatorChange?.(x) })),
                  { x: r.left, y: r.top - 4, compact: true },
                );
              }}
            >
              {a()}
            </span>
          )}
        </Show>
        {/* DataGrip's status bar has no transaction widget in Auto mode; Manual is worth a reminder. */}
        <Show when={!!props.txMode && props.txMode !== "Tx: Auto"}>
          <span class="dg-status-widget">{props.txMode}</span>
        </Show>
        <Show when={props.position}>
          {(c) => (
            <span class="dg-status-widget">
              {c().line}:{c().col}
              <Show when={c().chars}>{(n) => <>{` (${n()} char${n() === 1 ? "" : "s"}${breaks(c())})`}</>}</Show>
            </span>
          )}
        </Show>
        <Show when={props.lineSeparator}>
          <span class="dg-status-widget">{props.lineSeparator}</span>
        </Show>
        <Show when={props.encoding}>
          <span class="dg-status-widget">{props.encoding}</span>
        </Show>
        <Show when={props.indent}>
          {(t) => <span class="dg-status-widget">{t()}</span>}
        </Show>
        <Show when={props.readOnly != null}>
          <span class="dg-status-widget dg-status-icon" title={props.readOnly ? "Read-only" : "Writable"}>
            <Icon name="dg/locked" class={props.readOnly ? "" : "dg-dim"} />
          </span>
        </Show>
        {props.widgets}
        {/* notifications bell: the blue dot marks unread entries */}
        <span
          class="dg-status-widget dg-status-icon dg-status-bell dg-clickable"
          {...tip("Notifications")}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => props.onNotificationsClick?.()}
        >
          <Icon name="notifications" />
          <Show when={unread() > 0 && !props.notificationsOpen}>
            <i class="dg-status-dot" />
          </Show>
        </span>
      </div>
    </footer>
  );
}
