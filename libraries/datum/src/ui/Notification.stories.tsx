import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { onMount } from "solid-js";
import { fn } from "storybook/test";
import { withHosts } from "../storybook/withHosts";
import { Button } from "./Button";
import { type NotificationOptions, clearNotifications, notify } from "./Notification";

/** Story args: the notification options plus a logger for the action links. */
type Args = NotificationOptions & { onAction?: () => void };

const meta = {
  title: "Datum/Overlays/Notification",
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "fullscreen",
    docs: {
      story: { inline: false, iframeHeight: 460 },
      description: {
        component:
          "Balloon notifications. Call `notify(options)` from anywhere; `NotificationHost` (mounted once) stacks the balloons at the bottom right. " +
          "Each has a kind (info, success, warning, error), a title, a body and optional action links. Errors stay until dismissed, the rest hide after `timeout` ms " +
          "(10 s by default, 0 = sticky). Every notification is kept in the history (`notificationHistory`, `unreadNotificationCount`) that the status bar bell reads.",
      },
    },
  },
  args: { title: "Default SQL dialect", body: "The SQL dialect of this console is not set. Pick one to get the right completion.", kind: "info", timeout: 10000, onAction: fn() } as Args,
  argTypes: {
    kind: { control: "inline-radio", options: ["info", "success", "warning", "error"] },
    title: { control: "text" },
    body: { control: "text" },
    timeout: { control: { type: "number", min: 0, step: 1000 } },
    actions: { control: false },
    onAction: { description: "Story only: called by the action links, logged in the Actions panel.", table: { category: "Story" } },
  },
  render: ({ onAction, ...args }: Args) => (
    <div style={{ padding: "24px", display: "flex", gap: "8px" }}>
      <Button primary onClick={() => notify({ ...args, actions: [{ label: "Configure", run: () => onAction?.() }, { label: "Dismiss", run: () => onAction?.() }] })}>
        Notify
      </Button>
      <Button onClick={() => clearNotifications()}>Clear all</Button>
    </div>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "Set the options in the controls, then press Notify." } } },
};

export const Variants: Story = {
  parameters: { docs: { description: { story: "The four kinds, raised together. Errors stay by default; the others are kept on screen here with `timeout: 0`." } } },
  render: ({ onAction }) => {
    const run = () => onAction?.();
    onMount(() => {
      notify({ kind: "success", title: "Export finished", body: "orders.csv: 12 840 rows written in 1.2 s.", timeout: 0 });
      notify({ kind: "info", title: "Connected", body: "postgres@localhost (PostgreSQL 16.4)", timeout: 0 });
      notify({ kind: "warning", title: "Slow query", body: "The statement ran for 14 s. Consider an index on orders(customer_id).", actions: [{ label: "Explain plan", run }], timeout: 0 });
      notify({ kind: "error", title: "Cannot execute", body: 'ERROR: relation "orders" does not exist', actions: [{ label: "Go to schema", run }] });
    });
    return <div style={{ padding: "24px", color: "var(--dg-text-muted)" }}>Balloons stack at the bottom right.</div>;
  },
};

export const WithActions: Story = {
  parameters: { docs: { description: { story: "Action links under the body; each one runs its callback (logged in the Actions panel)." } } },
  render: ({ onAction }) => {
    const run = () => onAction?.();
    onMount(() =>
      notify({
        kind: "info",
        title: "Default SQL dialect",
        body: "You can set the SQL dialect in Settings > Database.",
        actions: [
          { label: "Configure", run },
          { label: "Don't show again", run },
        ],
        timeout: 0,
      }),
    );
    return <div />;
  },
};
