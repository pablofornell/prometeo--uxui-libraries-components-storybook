import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { withHosts } from "../storybook/withHosts";
import { Button, IconButton } from "./Button";
import { TooltipHost, tip, tooltip } from "./Tooltip";

void tooltip; // referenced so the `use:tooltip` directive below is kept by the compiler

declare module "solid-js" {
  namespace JSX {
    interface Directives {
      tooltip: { text?: string; shortcut?: string } | undefined;
    }
  }
}

const meta = {
  title: "DeepGit/Overlays/Tooltip",
  component: TooltipHost,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "The app tooltip: a short label with optional shortcut keycaps, rendered by `<TooltipHost />` as `role=\"tooltip\"`. It appears 450 ms after the pointer settles (60 ms when moving from one tooltip to the next) and hides on any key press. Attach it with the `use:tooltip` directive, by spreading `{...tip(text, shortcut)}`, or with a plain `title`, which the host adopts on hover so no native tooltip shows. `\\n` breaks lines. The text is a hint, not the only name: icon buttons still need `aria-label` (`IconButton` sets it from `label`).",
      },
    },
  },
} satisfies Meta<typeof TooltipHost>;

export default meta;
type Story = StoryObj<typeof meta>;

const box = { padding: "6px 10px", "box-shadow": "inset 0 0 0 1px var(--dg-border)", "border-radius": "4px" } as const;
const row = { display: "flex", gap: "16px", "align-items": "center" } as const;

export const Playground: Story = {
  parameters: { docs: { description: { story: "Edit the text and shortcut in Controls, then hover the box." } } },
  args: { text: "Fetch all repositories", shortcut: "Ctrl+T" } as never,
  argTypes: { text: { control: "text" }, shortcut: { control: "text" } } as never,
  render: (args: Record<string, unknown>) => (
    <span use:tooltip={{ text: String(args.text ?? ""), shortcut: args.shortcut ? String(args.shortcut) : undefined }} style={box}>
      Hover me
    </span>
  ),
};

export const TextOnly: Story = {
  parameters: { docs: { description: { story: "No shortcut." } } },
  render: () => <span {...tip("Last fetched 4 min ago")} style={box}>No shortcut</span>,
};

export const MultiLine: Story = {
  parameters: { docs: { description: { story: "Line breaks with `\\n`, for merge details." } } },
  render: () => <span {...tip("Merged into main\nby Lucía Martín\n10-11-2026 14:32:05 +01:00")} style={box}>Multi-line (\n)</span>,
};

export const Directive: Story = {
  parameters: { docs: { description: { story: "The `use:tooltip` directive." } } },
  render: () => <span use:tooltip={{ text: "Highlight the current path", shortcut: "Alt+H" }} style={box}>use:tooltip directive</span>,
};

export const NativeTitle: Story = {
  parameters: { docs: { description: { story: "A plain `title` attribute: the host adopts it, the browser tooltip never shows." } } },
  render: () => <span title="Open the console  Ctrl+`" style={box}>Native title (adopted)</span>,
};

export const OnButtons: Story = {
  parameters: { docs: { description: { story: "`Button` (`title` + `shortcut`) and `IconButton` (`label` + `shortcut`) wire the tooltip themselves." } } },
  render: () => (
    <div style={row}>
      <Button title="Commit staged changes" shortcut="Ctrl+Enter" variant="primary">Commit</Button>
      <IconButton icon="refresh" label="Refresh" shortcut="Ctrl+R" />
      <IconButton icon="fetch" label="Fetch" />
    </div>
  ),
};
