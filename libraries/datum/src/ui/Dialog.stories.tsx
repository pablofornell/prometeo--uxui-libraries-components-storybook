import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Show, createSignal } from "solid-js";
import { fn } from "storybook/test";
import { withHosts } from "../storybook/withHosts";
import { Button } from "./Button";
import { Checkbox } from "./Checkbox";
import { ComboBox, stringOptions } from "./ComboBox";
import { Dialog } from "./Dialog";
import { Tabs } from "./Tabs";
import { TextField } from "./TextField";

const meta = {
  title: "Datum/Overlays/Dialog",
  component: Dialog,
  tags: ["autodocs"],
  decorators: [withHosts],
  // a dialog covers the page: show it in its own frame on the docs page
  parameters: {
    layout: "fullscreen",
    docs: {
      story: { inline: false, iframeHeight: 460 },
      description: {
        component:
          "The modal dialog: a draggable title bar, a body and a footer of buttons (`buttons`, with one `primary`) plus an optional left-hand slot (`footerLeft`). " +
          "It is a `role=\"dialog\"` with `aria-modal`, labelled by its title. Esc calls `onClose`, Enter presses the primary button, Tab is trapped inside the frame and " +
          "the previously focused element gets the focus back on close; the element with `data-autofocus` (else the first field) takes the focus on open. `flush` removes the body padding for tabbed pages.",
      },
    },
  },
  args: { title: "Rename", width: 420, flush: false, onClose: fn() },
  argTypes: { title: { control: "text" }, width: { control: { type: "number", min: 280, max: 800, step: 20 } }, buttons: { control: false }, footerLeft: { control: false }, children: { control: false } },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "Esc cancels, Enter presses OK, Tab stays inside the frame, the title bar drags the dialog." } } },
  render: (args) => {
    const [open, setOpen] = createSignal(true);
    const [name, setName] = createSignal("orders");
    return (
      <>
        <div style={{ padding: "16px" }}>
          <Button onClick={() => setOpen(true)}>Rename…</Button>
        </div>
        <Show when={open()}>
          <Dialog
            {...args}
            onClose={() => {
              args.onClose();
              setOpen(false);
            }}
            buttons={[
              { label: "OK", primary: true, run: () => setOpen(false) },
              { label: "Cancel", run: () => setOpen(false) },
            ]}
          >
            <div style={{ display: "flex", "flex-direction": "column", gap: "8px" }}>
              <span>New name for table <b>public.orders</b>:</span>
              <TextField value={name()} onInput={setName} data-autofocus />
              <Checkbox label="Search in comments and strings" checked />
            </div>
          </Dialog>
        </Show>
      </>
    );
  },
};

export const TabbedDataSource: Story = {
  parameters: { docs: { description: { story: "The Data Sources layout: dialog tabs with `flush` content and a left-hand footer action." } } },
  args: { title: "Data Sources and Drivers", width: 560, flush: true },
  render: (args) => {
    const [open, setOpen] = createSignal(true);
    const [page, setPage] = createSignal("general");
    return (
      <>
        <div style={{ padding: "16px" }}>
          <Button onClick={() => setOpen(true)}>Open</Button>
        </div>
        <Show when={open()}>
          <Dialog
            {...args}
            onClose={() => setOpen(false)}
            footerLeft={<Button>Test Connection</Button>}
            buttons={[
              { label: "OK", primary: true, run: () => setOpen(false) },
              { label: "Cancel", run: () => setOpen(false) },
              { label: "Apply", disabled: true },
            ]}
          >
            <Tabs
              variant="dialog"
              active={page()}
              onSelect={setPage}
              items={[
                { id: "general", title: "General" },
                { id: "options", title: "Options" },
                { id: "ssh", title: "SSH/SSL" },
                { id: "schemas", title: "Schemas" },
              ]}
            />
            <div style={{ padding: "16px", display: "grid", "grid-template-columns": "90px 1fr", gap: "10px 12px", "align-items": "center" }}>
              <span>Name:</span>
              <TextField value="postgres@localhost" />
              <span>Host:</span>
              <TextField value="localhost" />
              <span>Port:</span>
              <TextField value="5432" />
              <span>Database:</span>
              <TextField value="shop" />
              <span>Auth:</span>
              <ComboBox options={stringOptions(["User & Password", "No auth", "pgpass"])} value="User & Password" />
            </div>
          </Dialog>
        </Show>
      </>
    );
  },
};

export const Confirmation: Story = {
  args: { title: "Drop Table", width: 380 },
  parameters: { docs: { description: { story: "A short destructive confirmation." } } },
  render: (args) => (
    <Dialog {...args} buttons={[{ label: "Drop", primary: true }, { label: "Cancel" }]}>
      Drop table <b>public.order_items</b>? This cannot be undone.
    </Dialog>
  ),
};
