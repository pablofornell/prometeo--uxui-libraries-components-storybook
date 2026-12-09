import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { openFirstButton, withHosts } from "../storybook/withHosts";
import { Button } from "./Button";
import { ConfirmDialog, type ConfirmProps, type ConfirmResult } from "./ConfirmDialog";
import { openDialog } from "./Dialog";
import { toast } from "./Toast";

type Props = ConfirmProps;

const meta = {
  title: "DeepGit/Overlays/ConfirmDialog",
  component: ConfirmDialog as unknown as (p: Props) => any,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Ready-made confirmation for one action, opened with `openDialog(ConfirmDialog, props)`; resolves to `{ checked }` (the state of each optional checkbox) or `undefined` when cancelled. The primary button names the action (\"Delete branch\", never \"OK\"); set `danger` for destructive ones. Built on `Dialog`: Enter confirms, Esc cancels, focus is trapped and returns to the trigger. The canvas opens it on load; on this page, press the button.",
      },
    },
  },
  args: {
    title: "Delete branch",
    message: "Delete the local branch feature/PAY-2318-refunds in api-gateway? It is merged into main.",
    confirmLabel: "Delete branch",
    danger: true,
    cancelLabel: "Cancel",
  },
  argTypes: {
    danger: { control: "boolean" },
    title: { control: "text" },
    message: { control: "text" },
    confirmLabel: { control: "text" },
    cancelLabel: { control: "text" },
    checkboxes: { control: "object" },
  },
  render: (args) => (
    <Button
      variant={args.danger ? "danger" : "primary"}
      onClick={async () => {
        const r: ConfirmResult | undefined = await openDialog(ConfirmDialog, args);
        toast({ kind: "info", title: r ? "Confirmed" : "Cancelled", body: r ? JSON.stringify(r.checked) : undefined });
      }}
    >
      {args.confirmLabel}…
    </Button>
  ),
  play: openFirstButton,
} satisfies Meta<Props>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Neutral: Story = {
  parameters: { docs: { description: { story: "Non-destructive confirmation: accent primary button." } } },
  args: { title: "Fetch all repositories", message: "Fetch 12 repositories from their remotes?", confirmLabel: "Fetch 12 repositories", danger: false },
};

export const WithCheckboxes: Story = {
  parameters: { docs: { description: { story: "Several paragraphs and option checkboxes; their state comes back in `checked`." } } },
  args: {
    title: "Delete branch",
    message: ["Delete feature/PAY-2318-refunds?", "The branch is merged into main, so no commit is lost."],
    confirmLabel: "Delete branch",
    danger: true,
    checkboxes: [
      { id: "remote", label: "Also delete origin/feature/PAY-2318-refunds", checked: false },
      { id: "all", label: "In all 3 repositories that have it", checked: true },
    ],
  },
};

export const DiscardChanges: Story = {
  parameters: { docs: { description: { story: "Irreversible action: the label states the scope (\"Discard 3 files\")." } } },
  args: { title: "Discard changes", message: "Discard changes in 3 files? This cannot be undone.", confirmLabel: "Discard 3 files", danger: true },
};
