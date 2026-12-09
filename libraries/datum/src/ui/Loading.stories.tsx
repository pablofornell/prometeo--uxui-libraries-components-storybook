import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { onCleanup, onMount } from "solid-js";
import { withHosts } from "../storybook/withHosts";
import { Loading, type LoadingProps } from "./Loading";
import { createPhaseLog, type LoadingPhase } from "./phaseLog";

const Box = (props: { children: any; height?: number }) => (
  <div style={{ position: "relative", width: "420px", height: (props.height ?? 140) + "px", background: "var(--dg-island-bg)", "border-radius": "10px" }}>{props.children}</div>
);

const meta = {
  title: "Datum/Primitives/Loading",
  component: Loading,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "The in-place progress indicator of a panel that is waiting for the database: a spinner and the current phase, or a mini log with a line per phase " +
          "(spinner while running, a check and the elapsed time when done, a cross when failed). It shows only after `delay` ms, so fast work never flashes it, " +
          "and reserves `maxLines` rows so the block keeps its height. It is a polite `role=\"status\"` live region. `createPhaseLog()` builds the log with real timings.",
      },
    },
  },
  args: { active: true, phase: "Introspecting schema public…", delay: 0, compact: false, maxLines: 4 },
  argTypes: { log: { control: false }, phase: { control: "text" }, delay: { control: { type: "number", min: 0, step: 50 } } },
  render: (args: LoadingProps) => (
    <Box>
      <Loading {...args} />
    </Box>
  ),
} satisfies Meta<typeof Loading>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Compact: Story = {
  args: { compact: true, phase: "Loading rows…" },
  parameters: { docs: { description: { story: "The one-line form for small areas such as a grid page." } } },
};

const LOG: LoadingPhase[] = [
  { id: 1, text: "Connecting to postgres@localhost…", status: "done", startedAt: 0, ms: 38 },
  { id: 2, text: "Reading schemas…", status: "done", startedAt: 38, ms: 120 },
  { id: 3, text: "Reading tables of sales…", status: "running", startedAt: 158 },
];

export const PhaseLog: Story = {
  args: { phase: undefined, log: LOG },
  parameters: { docs: { description: { story: "The mini log: a check and the elapsed time on the ended phases, a spinner on the running one." } } },
};

export const Error: Story = {
  args: { phase: undefined, log: [LOG[0], { id: 2, text: "Reading schemas…", status: "failed", startedAt: 38, ms: 5000 }] },
  parameters: { docs: { description: { story: "A phase that failed after 5 s." } } },
};

export const Live: Story = {
  args: { phase: undefined },
  parameters: { docs: { description: { story: "`createPhaseLog` feeding the component with real timings: three phases over about three seconds." } } },
  render: (args) => {
    const log = createPhaseLog();
    const timers: number[] = [];
    onMount(() => {
      log.step("Connecting to postgres@localhost…");
      timers.push(window.setTimeout(() => log.step("Reading schemas…"), 900));
      timers.push(window.setTimeout(() => log.step("Reading tables of sales…"), 1900));
      timers.push(window.setTimeout(() => log.finish(), 3200));
    });
    onCleanup(() => timers.forEach((t) => window.clearTimeout(t)));
    return (
      <Box>
        <Loading {...args} log={log.phases()} active={true} />
      </Box>
    );
  },
};
