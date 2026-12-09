import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { withHosts } from "../storybook/withHosts";
import { EditorEmptyPlaceholder, EditorViewPlaceholder, ExplorerBodyPlaceholder, ExplorerToolbarPlaceholder, OutputBodyPlaceholder } from "./Placeholders";

const Box = (props: { children: any; width?: number; height?: number }) => (
  <div class="dg-island" style={{ display: "flex", "flex-direction": "column", width: (props.width ?? 380) + "px", height: (props.height ?? 300) + "px" }}>
    {props.children}
  </div>
);

const meta = {
  title: "Datum/Shell/Placeholders",
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "What the shell shows where the host passes no content: the explorer body (a working sample Tree) and toolbar, the output log, a tab's view and the empty editor hints. " +
          "Hosts replace them with their own panels; they are exported for prototypes and for tests of the shell.",
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const ExplorerBody: Story = {
  parameters: { docs: { description: { story: "The Database Explorer body: a sample tree with lazy schemas." } } },
  render: () => (
    <Box height={340}>
      <ExplorerBodyPlaceholder />
    </Box>
  ),
};

export const ExplorerToolbar: Story = {
  parameters: { docs: { description: { story: "The explorer toolbar: New, Data Sources, Refresh and the registry-backed actions." } } },
  render: () => (
    <Box height={50}>
      <ExplorerToolbarPlaceholder />
    </Box>
  ),
};

export const OutputBody: Story = {
  parameters: { docs: { description: { story: "The Database Output body before the first query." } } },
  render: () => (
    <Box height={120}>
      <OutputBodyPlaceholder />
    </Box>
  ),
};

export const EditorView: Story = {
  parameters: { docs: { description: { story: "The view of a tab when the host has none: it names the tab's kind." } } },
  render: () => (
    <Box height={160}>
      <EditorViewPlaceholder tab={{ id: "t", title: "orders", kind: "table", closeable: true, pinned: false }} />
    </Box>
  ),
};

export const EditorEmpty: Story = {
  parameters: { docs: { description: { story: "The editor island with no tab open: the shortcut hints." } } },
  render: () => (
    <Box height={200}>
      <EditorEmptyPlaceholder />
    </Box>
  ),
};
