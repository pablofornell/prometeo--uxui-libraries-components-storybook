import { For, createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { openFirstButton, withHosts } from "../storybook/withHosts";
import { Button } from "./Button";
import { Checkbox } from "./Checkbox";
import { Dialog, type DialogComponentProps, type DialogProps, openDialog } from "./Dialog";
import { TextField } from "./TextField";
import { toast } from "./Toast";

const meta = {
  title: "DeepGit/Overlays/Dialog",
  component: Dialog,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Modal dialog frame: title, body, and a footer with Cancel and one primary action (rightmost, `danger` for destructive ones), plus optional `footerLeft` content. Widths: 480 px, `wide` 640 px, `large` up to 1040 x 700 px. Open it with `openDialog(Component, props)`, which mounts it in `DialogHost` and resolves with the value passed to `close(result)` (undefined when cancelled); dialogs stack. Keyboard: Esc closes, Enter runs the primary action, Tab is trapped inside, focus returns to the trigger. The canvas opens it on load; on this page, press the button.",
      },
    },
  },
  args: { title: "New branch", width: "normal", cancel: true, cancelLabel: "Cancel", onClose: () => {}, children: "" },
  argTypes: {
    width: { control: "inline-radio", options: ["normal", "wide", "large"] },
    cancel: { control: "boolean" },
    cancelLabel: { control: "text" },
    title: { control: "text" },
    children: { table: { disable: true } },
    onClose: { table: { disable: true } },
    primary: { table: { disable: true } },
    footerLeft: { table: { disable: true } },
  },
  // One button opens the dialog; Canvas stories click it on load (see `play`).
  render: (args) => (
    <Button
      variant="primary"
      onClick={async () => {
        const r = await openDialog(BranchDialog, { value: "feature/PAY-2331-sepa-mandates", frame: { title: args.title, width: args.width, cancel: args.cancel, cancelLabel: args.cancelLabel } });
        toast({ kind: "info", title: "Dialog closed", body: r === undefined ? "Cancelled" : `Result: ${r}` });
      }}
    >
      Open dialog
    </Button>
  ),
  play: openFirstButton,
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

function BranchDialog(props: { value: string; frame?: Partial<DialogProps> } & DialogComponentProps<string>) {
  const [name, setName] = createSignal(props.value);
  const [checkout, setCheckout] = createSignal(true);
  return (
    <Dialog
      title="New branch"
      {...props.frame}
      onClose={() => props.close()}
      primary={{ label: "Create branch", disabled: !name().trim(), onClick: () => props.close(name().trim()) }}
      footerLeft={<Checkbox checked={checkout()} onChange={setCheckout} label="Check out after creating" />}
    >
      <div style={{ display: "flex", "flex-direction": "column", gap: "8px" }}>
        <span class="dg-muted">Create from <code>feature/PAY-2318-refunds</code> in 3 repositories.</span>
        <TextField value={name()} onInput={setName} placeholder="Branch name" />
      </div>
    </Dialog>
  );
}

function DangerDialog(props: DialogComponentProps<boolean>) {
  return (
    <Dialog title="Hard reset ledger-service" onClose={() => props.close()} primary={{ label: "Reset --hard", danger: true, onClick: () => props.close(true) }}>
      <p>Reset <code>main</code> to <code>9f3c1ab</code>? 4 commits and 3 uncommitted files will be lost.</p>
    </Dialog>
  );
}

const FILES = ["src/refunds/controller.rs", "src/refunds/model.rs", "migrations/0042_add_refund_reason.sql", "Cargo.lock", "src/payments/gateway.rs"];

function WideDialog(props: { size: "wide" | "large" } & DialogComponentProps<void>) {
  return (
    <Dialog title="Files changed in 9f3c1ab" width={props.size} cancel={false} onClose={() => props.close()} primary={{ label: "Close", onClick: () => props.close() }}>
      <ul class="dg-selectable" style={{ display: "flex", "flex-direction": "column", gap: "4px", "min-height": props.size === "large" ? "360px" : "auto" }}>
        <For each={FILES}>{(f) => <li class="dg-mono">{f}</li>}</For>
      </ul>
    </Dialog>
  );
}

function StackDialog(props: DialogComponentProps<void>) {
  return (
    <Dialog title="Settings" onClose={() => props.close()} primary={{ label: "Done", onClick: () => props.close() }}>
      <Button onClick={() => void openDialog(DangerDialog, {})}>Open a second dialog on top</Button>
    </Dialog>
  );
}

const trigger = (label: string, open: () => void, variant: "default" | "primary" | "danger" = "default") => (
  <Button variant={variant} onClick={open}>{label}</Button>
);

export const Playground: Story = {};

export const WithFooterCheckbox: Story = {
  parameters: { docs: { description: { story: "Empty name: the primary button stays disabled until a name is typed. `footerLeft` holds the checkbox." } } },
  render: () => trigger("Open dialog", () => void openDialog(BranchDialog, { value: "" }), "primary"),
};

export const DestructiveAction: Story = {
  parameters: { docs: { description: { story: "`primary.danger`: red primary button for an irreversible action." } } },
  render: () => trigger("Hard reset…", () => void openDialog(DangerDialog, {}), "danger"),
};

export const Wide: Story = {
  parameters: { docs: { description: { story: "`width=\"wide\"` (640 px), with no Cancel button." } } },
  render: () => trigger("Open wide dialog", () => void openDialog(WideDialog, { size: "wide" as const })),
};

export const Large: Story = {
  parameters: { docs: { description: { story: "`width=\"large\"`, the Settings frame: the body fills up to 1040 x 700 px." } } },
  render: () => trigger("Open large dialog", () => void openDialog(WideDialog, { size: "large" as const })),
};

export const Stacked: Story = {
  parameters: { docs: { description: { story: "A dialog opened from another one stacks on top; Esc closes the top one first." } } },
  render: () => trigger("Open settings", () => void openDialog(StackDialog, {})),
};
