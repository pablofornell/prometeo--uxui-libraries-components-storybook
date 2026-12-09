import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { createSignal } from "solid-js";
import { fn } from "storybook/test";
import { withHosts } from "../storybook/withHosts";
import { StatusBar, type StatusBarProps } from "./StatusBar";

const PATH = [
  { label: "postgres@localhost", icon: "dg/dbms" },
  { label: "shop", icon: "dg/database" },
  { label: "public", icon: "dg/schema" },
  { label: "orders", icon: "dg/table" },
];

const meta = {
  title: "Datum/Shell/StatusBar",
  component: StatusBar,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The 28 px status bar: the breadcrumb path of the current object on the left, then the background tasks (progress, cancel, a `+n` list), and on the right the widgets of " +
          "the focused view: caret position and selection, line separator, encoding, indent, read-only lock and Tx mode for an editor, or the aggregate of the selection for a grid. " +
          "The bell shows unread notifications. Every field is a prop; `null` hides a widget.",
      },
    },
  },
  args: {
    onAggregatorChange: fn(),
    onNotificationsClick: fn(),
    path: PATH,
    position: { line: 6, col: 19 },
    lineSeparator: "LF",
    encoding: "UTF-8",
    indent: "4 spaces",
    readOnly: false,
    txMode: "Tx: Auto",
    unreadNotifications: 0,
    notificationsOpen: false,
  },
  argTypes: {
    path: { control: "object" },
    tasks: { control: "object" },
    txMode: { control: "select", options: [null, "Tx: Auto", "Tx: Manual"] },
    readOnly: { control: "select", options: [null, false, true] },
    widgets: { control: false },
    unreadNotifications: { control: { type: "number", min: 0 } },
  },
} satisfies Meta<StatusBarProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "A console focused: path, caret, separators, encoding, indent, lock and Tx mode." } } },
};

export const Selection: Story = {
  args: { position: { line: 6, col: 19, chars: 5, breaks: 2 } },
  parameters: { docs: { description: { story: "A selection: the caret widget adds the selected characters and line breaks." } } },
};

export const ManualTransactionMode: Story = { args: { txMode: "Tx: Manual" } };

export const ReadOnly: Story = { args: { readOnly: true } };

export const UnreadNotifications: Story = {
  args: { unreadNotifications: 3 },
  parameters: { docs: { description: { story: "Unread notifications: a blue dot on the bell." } } },
};

export const BackgroundTasks: Story = {
  parameters: { docs: { description: { story: "A running task with progress and cancel; more than one adds a `+n` list." } } },
  args: {
    tasks: [
      { title: "Introspecting shop", progress: 0.6, onCancel: () => {} },
      { title: "Exporting orders" },
      { title: "Indexing" },
    ],
  },
};

export const Loading: Story = {
  args: { tasks: [{ title: "Connecting…", onCancel: () => {} }] },
  parameters: { docs: { description: { story: "A task without progress: an indeterminate bar." } } },
};

export const GridAggregate: Story = {
  parameters: { docs: { description: { story: "A grid focused: the aggregate of the selection replaces the caret widgets (click it to pick another)." } } },
  render: (args) => {
    const [agg, setAgg] = createSignal("Sum: 182 940.15");
    return (
      <StatusBar
        {...args}
        position={{ line: 2, col: 3 }}
        lineSeparator={null}
        encoding={null}
        indent={null}
        readOnly={null}
        aggregator={agg()}
        aggregators={["Sum", "Average", "Min", "Max", "Count"]}
        aggregatorChoice="Sum"
        onAggregatorChange={(n) => {
          setAgg(n + ": 42");
          args.onAggregatorChange?.(n);
        }}
      />
    );
  },
};

export const Empty: Story = {
  args: { path: [], position: null, lineSeparator: null, encoding: null, indent: null, readOnly: null, txMode: null },
  parameters: { docs: { description: { story: "Nothing focused: every widget hidden with `null`." } } },
};
