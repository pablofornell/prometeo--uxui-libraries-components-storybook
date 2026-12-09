import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Show, createSignal } from "solid-js";
import { fn } from "storybook/test";
import { CUSTOMER_COLUMNS, TABLES } from "../storybook/shopData";
import { withHosts } from "../storybook/withHosts";
import { showOsd } from "../ui/Osd";
import { previewSql } from "./sql/sql";
import { PendingSqlPreview } from "./SqlPreview";
import { NEW_ROW, type GridChange } from "./types";

const c3 = TABLES.customers.row(2);
const c8 = TABLES.customers.row(7);
const CHANGES: GridChange[] = [
  { kind: "update", row: 2, key: { id: c3[0] }, values: { email: "ana.berg@example.org", loyalty_points: 1200 } },
  { kind: "update", row: 5, key: { id: 6 }, values: { city: null, is_active: false } },
  { kind: "delete", row: 7, key: { id: c8[0] }, values: {} },
  { kind: "insert", row: NEW_ROW, key: {}, values: { email: "new.customer@example.com", full_name: "New Customer", country: "ES", created_at: { $default: true }, is_active: true, preferences: { newsletter: true } } },
];
const ref = { schema: "public", name: "customers", kind: "table" as const };

const meta = {
  title: "Datum/Grid/PendingSqlPreview",
  component: PendingSqlPreview,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      story: { inline: false, iframeHeight: 460 },
      description: {
        component:
          "Preview Pending Changes: a popup with the SQL that Submit would run, highlighted, and Submit / Cancel. Ctrl+Enter submits, Esc cancels; `readOnly` drops Submit. " +
          "The host builds the text from the grid's pending changes (`api.getChanges()`) with the library's SQL builder (`previewSql`, ported from the app's `features/table/sql.ts`). " +
          "Exported from `SqlPreview.tsx`.",
      },
    },
  },
  args: { sql: previewSql("postgres", ref, CUSTOMER_COLUMNS, CHANGES), readOnly: false, submitLabel: "Submit", cancelLabel: "Cancel", onSubmit: fn(), onCancel: fn() },
  argTypes: { sql: { control: "text" }, bounds: { control: false } },
  render: (args) => {
    const [open, setOpen] = createSignal(true);
    return (
      <div style={{ height: "420px" }}>
        <button class="dgg-btn" onClick={() => setOpen(true)}>
          Preview Pending Changes
        </button>
        <Show when={open()}>
          <PendingSqlPreview
            {...args}
            onSubmit={() => (showOsd("Submit"), args.onSubmit(), setOpen(false))}
            onCancel={() => (args.onCancel(), setOpen(false))}
          />
        </Show>
      </div>
    );
  },
} satisfies Meta<typeof PendingSqlPreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "Two updates, a delete and an insert with a DEFAULT and a jsonb value (PostgreSQL)." } } },
};

export const MySql: Story = {
  name: "MySQL",
  args: { sql: previewSql("mysql", { ...ref, schema: "shop" }, CUSTOMER_COLUMNS, CHANGES) },
  parameters: { docs: { description: { story: "The same changes for MySQL (backtick quoting)." } } },
};

export const ReadOnly: Story = {
  args: { readOnly: true },
  parameters: { docs: { description: { story: "A read-only preview: no Submit." } } },
};
