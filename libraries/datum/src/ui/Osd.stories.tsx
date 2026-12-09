import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { createSignal, onMount } from "solid-js";
import { withHosts } from "../storybook/withHosts";
import { Button } from "./Button";
import { showOsd } from "./Osd";
import { TextField } from "./TextField";

const meta = {
  title: "Datum/Overlays/Osd",
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "fullscreen",
    docs: {
      story: { inline: false, iframeHeight: 220 },
      description: {
        component:
          "The on-screen display: `showOsd(text)` shows a short message in the middle of the window for 1.2 s, replacing the one on screen. " +
          "The app uses it to confirm a setting changed by a gesture (UI scale, editor font size with Ctrl+wheel). `OsdHost` (mounted once) renders it as a polite `role=\"status\"` live region.",
      },
    },
  },
  args: { text: "UI scale 120%" },
  argTypes: { text: { control: "text" } },
  render: (args: { text: string }) => {
    const [t, setT] = createSignal(args.text);
    onMount(() => showOsd(args.text));
    return (
      <div style={{ padding: "24px", display: "flex", gap: "8px", "align-items": "center" }}>
        <div style={{ width: "240px" }}>
          <TextField value={t()} onInput={setT} />
        </div>
        <Button onClick={() => showOsd(t())}>Show</Button>
      </div>
    );
  },
} satisfies Meta<{ text: string }>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "Shows the text once on load; edit it and press Show to raise it again." } } },
};

export const FontSize: Story = {
  args: { text: "Editor font size 14" },
  parameters: { docs: { description: { story: "The message of a Ctrl+wheel zoom in the SQL editor." } } },
};
