import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ProgressBar, Spinner } from "./Spinner";

const meta = {
  title: "DeepGit/Primitives/Spinner",
  component: Spinner,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "`Spinner` is a rotating arc in the current text colour for short waits of unknown length (a fetch in a row, a button busy state); it is a `progressbar` named \"Loading\". `ProgressBar` is the 4 px bar for longer operations: determinate with `value` / `max` (it exposes `aria-valuenow` and `aria-valuemax`) or `indeterminate` when the total is unknown; 96 px wide by default.",
      },
    },
  },
  args: { size: 16 },
  argTypes: { size: { control: { type: "range", min: 10, max: 64, step: 1 } } },
} satisfies Meta<typeof Spinner>;

export default meta;
type Story = StoryObj<typeof meta>;

const col = { display: "flex", "flex-direction": "column", gap: "16px", "align-items": "flex-start" } as const;

export const Playground: Story = {};

export const Sizes: Story = {
  parameters: { docs: { description: { story: "12, 16 (default), 24 and 40 px." } } },
  render: () => (
    <div style={{ display: "flex", gap: "16px", "align-items": "center" }}>
      <Spinner size={12} />
      <Spinner size={16} />
      <Spinner size={24} />
      <Spinner size={40} />
    </div>
  ),
};

export const Determinate: Story = {
  parameters: { docs: { description: { story: "0, 7 and 12 of 12, and 42 % on a 240 px bar." } } },
  render: () => (
    <div style={col}>
      <ProgressBar value={0} max={12} />
      <ProgressBar value={7} max={12} />
      <ProgressBar value={12} max={12} />
      <ProgressBar value={42} width={240} />
    </div>
  ),
};

export const Indeterminate: Story = {
  parameters: { docs: { description: { story: "Looping bar at the default and a custom width." } } },
  render: () => (
    <div style={col}>
      <ProgressBar indeterminate />
      <ProgressBar indeterminate width={240} />
    </div>
  ),
};

export const InStatusRow: Story = {
  parameters: { docs: { description: { story: "Both together in a status row, as the app shows a multi-repository fetch." } } },
  render: () => (
    <div style={{ display: "flex", gap: "10px", "align-items": "center" }}>
      <Spinner size={14} />
      <span>Fetching ledger-service…</span>
      <ProgressBar value={7} max={12} />
      <span class="dg-muted">7 / 12 repositories</span>
    </div>
  ),
};
