import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { isDocs, withHosts } from "../storybook/withHosts";
import { Button } from "./Button";
import { Badge } from "./Badge";
import { type ToastKind, ToastHost, clearNotifications, dismissToast, notifications, toast, unreadCount } from "./Toast";

const meta = {
  title: "DeepGit/Overlays/Toast",
  component: ToastHost,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Transient notification fired with `toast({ kind, title, body, actions })` and rendered by `<ToastHost />`, docked at the bottom-left (width `--dg-toast-width`). The title states the past-tense action and its scope (\"Pushed 3 commits\"), the body what changed. Success and info close after 6 s (the timer pauses on hover; `timeout` overrides it, 0 keeps it); warning and error stay until closed. At most 3 show at once, older ones collapse into \"N more notifications\", and every toast is kept in `notifications()` for a notifications panel. The canvas fires the samples on load; on this page, press the buttons.",
      },
    },
  },
} satisfies Meta<typeof ToastHost>;

export default meta;
type Story = StoryObj<typeof meta>;

const SAMPLES: Record<ToastKind, Parameters<typeof toast>[0]> = {
  success: {
    kind: "success",
    title: "Checked out in 2 repos",
    body: "feature/PAY-2318-refunds in api-gateway and ledger-service. 9 repos skipped.",
    actions: [{ label: "Open matrix", onClick: () => {} }, { label: "Show in console", onClick: () => {} }],
  },
  info: { kind: "info", title: "Fetched 12 repositories", body: "3 have new commits." },
  warning: { kind: "warning", title: "Conflicts in ledger-service", body: "Rebase stopped at 2 of 5 commits." },
  error: {
    kind: "error",
    title: "Push rejected by origin",
    body: "The remote has 2 new commits. Pull, then push again.",
    actions: [{ label: "Show in console", onClick: () => {} }],
  },
};

const row = { display: "flex", gap: "10px", "flex-wrap": "wrap" } as const;

export const Playground: Story = {
  args: { kind: "success", title: "Pushed 3 commits", body: "feature/PAY-2318-refunds to origin.", timeout: 6000 } as never,
  argTypes: {
    kind: { control: "select", options: ["success", "info", "warning", "error"] },
    title: { control: "text" },
    body: { control: "text" },
    timeout: { control: "number", description: "Auto-close in ms; 0 = never. Warning and error ignore the default." },
  } as never,
  render: (args: Record<string, unknown>) => (
    <Button variant="primary" onClick={() => toast({ ...SAMPLES.success, ...(args as object) } as Parameters<typeof toast>[0])}>
      Show toast
    </Button>
  ),
};

export const Variants: Story = {
  parameters: { docs: { description: { story: "Success, info, warning and error. Each button fires one." } } },
  render: () => (
    <div style={row}>
      {(Object.keys(SAMPLES) as ToastKind[]).map((k) => (
        <Button onClick={() => toast(SAMPLES[k])}>Toast {k}</Button>
      ))}
    </div>
  ),
  play: async ({ viewMode }) => {
    if (isDocs({ viewMode })) return;
    await new Promise((r) => setTimeout(r, 100));
    (Object.keys(SAMPLES) as ToastKind[]).forEach((k) => toast({ ...SAMPLES[k], timeout: 0 }));
  },
};

export const WithActions: Story = {
  parameters: { docs: { description: { story: "A success toast with two actions under the body." } } },
  render: () => <Button onClick={() => toast(SAMPLES.success)}>Success with two actions</Button>,
};

export const Overflow: Story = {
  parameters: { docs: { description: { story: "More than 3 toasts: the older ones collapse into \"N more notifications\"." } } },
  render: () => (
    <Button onClick={() => ["api-gateway", "ledger-service", "refunds-worker", "web-checkout", "shared-proto"].forEach((r) => toast({ kind: "warning", title: `Fetch failed in ${r}`, body: "Authentication required." }))}>
      Fire 5 warnings
    </Button>
  ),
};

export const Notifications: Story = {
  parameters: { docs: { description: { story: "Every toast is kept in `notifications()`; `unreadCount()` drives the dot on the bell." } } },
  render: () => (
    <div style={row}>
      <Button onClick={() => toast({ ...SAMPLES.info, timeout: 1500 })}>Add notification</Button>
      <Button onClick={() => clearNotifications()}>Clear</Button>
      <span>
        {notifications().length} kept <Badge tone="accent">{unreadCount()} unread</Badge>
      </span>
      <Button variant="ghost" onClick={() => notifications().forEach((n) => dismissToast(n.id))}>Dismiss all</Button>
    </div>
  ),
};
