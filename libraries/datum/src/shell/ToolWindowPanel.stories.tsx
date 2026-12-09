import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { fn } from "storybook/test";
import { docOnly } from "../storybook/argTypes";
import { ActionButton, ToolbarSeparator } from "../ui/ActionButton";
import { Tabs } from "../ui/Tabs";
import { Tree } from "../ui/Tree";
import { withHosts } from "../storybook/withHosts";
import { SampleOutputLog } from "../storybook/SampleViews";
import { ExplorerToolbarPlaceholder } from "./Placeholders";
import { explorerLoader, explorerRoots } from "./stories-data";
import { ToolWindowPanel, type ToolWindowPanelProps } from "./ToolWindowPanel";

/** The panel is a grid item of `Shell`; here it gets a flex box to live in. */
const Box = (props: { children: any; width?: number; height?: number }) => (
  <div style={{ display: "flex", "flex-direction": "column", width: (props.width ?? 380) + "px", height: (props.height ?? 440) + "px", background: "var(--dg-window-bg)", padding: "3px", "box-sizing": "border-box" }}>
    {props.children}
  </div>
);

const meta = {
  title: "Datum/Shell/ToolWindowPanel",
  component: ToolWindowPanel,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "A tool window island: the header (title or a custom `header` such as result tabs, hover `headerActions`, the options menu with Move To / Resize / Maximize / Hide, and a hide button), " +
          "an optional `toolbar` row and the body. Header actions show while the window is hovered or focused, or always when `active`. Double-clicking the header toggles maximize. " +
          "State lives in the host: `visible`, `active`, `maximized` and the anchor are props, and the menu reports `onHide`, `onToggleMaximize`, `onMove` and `onStretch`.",
      },
    },
  },
  args: {
    id: "explorer",
    title: "Database Explorer",
    anchor: "left",
    visible: true,
    active: false,
    maximized: false,
    onHide: fn(),
    onToggleMaximize: fn(),
    onMove: fn(),
    onStretch: fn(),
    onActivate: fn(),
  },
  argTypes: {
    anchor: { control: "inline-radio", options: ["left", "right", "bottom"] },
    ...docOnly(["header", "headerActions", "toolbar", "children", "extraOptions", "stretchDirs", "style"]),
  },
  render: (args: ToolWindowPanelProps) => (
    <Box>
      <ToolWindowPanel
        {...args}
        toolbar={<ExplorerToolbarPlaceholder />}
        headerActions={
          <>
            <ActionButton icon="locate" title="Select Opened File" />
            <ActionButton icon="expand-all" title="Expand All" />
            <ActionButton icon="collapse-all" title="Collapse All" />
          </>
        }
      >
        <Tree roots={explorerRoots()} loadChildren={explorerLoader(250)} initialExpanded={["ds", "db", "public"]} />
      </ToolWindowPanel>
    </Box>
  ),
} satisfies Meta<ToolWindowPanelProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "The Database Explorer: title, hover actions (locate, expand, collapse), the options menu and hide; the toolbar and a tree below." } } },
};

export const Active: Story = {
  args: { active: true },
  parameters: { docs: { description: { story: "`active` keeps the header actions visible without hover." } } },
};

export const OutputWithResultTabs: Story = {
  parameters: { docs: { description: { story: "The Database Output window: result tabs in the header, no toolbar." } } },
  args: { id: "output", title: "Database Output", anchor: "bottom" },
  render: (args) => (
    <Box width={620} height={260}>
      <ToolWindowPanel
        {...args}
        header={
          <Tabs
            variant="result"
            active="out"
            items={[
              { id: "out", title: "Output" },
              { id: "r1", title: "revenue 1", icon: "dg/table", closeable: true },
            ]}
          />
        }
        headerActions={<ActionButton icon="dg/editor-output" title="Open in Editor" />}
      >
        <SampleOutputLog />
      </ToolWindowPanel>
    </Box>
  ),
};

export const WithToolbarOnly: Story = {
  parameters: { docs: { description: { story: "A plain title with a toolbar row and an empty body." } } },
  args: { id: "services", title: "Services", anchor: "bottom" },
  render: (args) => (
    <Box width={420} height={220}>
      <ToolWindowPanel
        {...args}
        toolbar={
          <div class="dg-toolbar dg-tw-toolbar">
            <ActionButton icon="run" title="Run" />
            <ActionButton icon="stop" title="Stop" />
            <ToolbarSeparator />
            <ActionButton icon="refresh" title="Reload" />
          </div>
        }
      >
        <div class="dg-placeholder-center">No services</div>
      </ToolWindowPanel>
    </Box>
  ),
};

export const HiddenUntilShown: Story = {
  args: { visible: false },
  parameters: { docs: { description: { story: "`visible: false`: nothing shows. Once shown, a panel keeps its body mounted and hides it with CSS." } } },
};
