import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { createSignal } from "solid-js";
import { fn } from "storybook/test";
import { withHosts } from "../storybook/withHosts";
import { Button } from "../ui/Button";
import { AboutDialog, type AboutDialogProps } from "./AboutDialog";

const INFO = {
  name: "Datum",
  version: "1.1.2",
  buildDate: "2026-12-01T10:00:00.000Z",
  tauriVersion: "2.9.0" as string | null,
  platform: "Linux",
  license: "MIT",
  userAgent: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/605.1.15 (KHTML, like Gecko)",
};

const meta = {
  title: "Datum/Shell/AboutDialog",
  component: AboutDialog,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "fullscreen",
    docs: {
      story: { inline: false, iframeHeight: 460 },
      description: {
        component:
          "Help > About: the Datum logo, the product name and tagline, and the rows (version, author, build date, Tauri runtime, platform, license) from the `info` prop. " +
          "\"Copy version info\" puts all of it, plus the webview user agent, on the clipboard. It is a `Dialog`: Esc, the close button and OK call `onClose`; the host owns `open`.",
      },
    },
  },
  args: { open: true, info: INFO, tagline: "A lightweight database client.", onClose: fn() },
  argTypes: { info: { control: "object" }, tagline: { control: "text" }, logoUrl: { control: "text" } },
  render: (args: AboutDialogProps) => {
    const [open, setOpen] = createSignal(args.open);
    return (
      <>
        <div style={{ padding: "16px" }}>
          <Button onClick={() => setOpen(true)}>About…</Button>
        </div>
        <AboutDialog
          {...args}
          open={open()}
          onClose={() => {
            args.onClose();
            setOpen(false);
          }}
        />
      </>
    );
  },
} satisfies Meta<AboutDialogProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "\"Copy version info\" puts the product, every row and the webview on the clipboard." } } },
};

export const WithoutRuntime: Story = {
  args: { info: { ...INFO, tauriVersion: null, platform: "macOS" } },
  parameters: { docs: { description: { story: "In a browser there is no desktop runtime: the Tauri row says \"not available\"." } } },
};
