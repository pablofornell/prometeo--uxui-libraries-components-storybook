import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { docOnly } from "../storybook/argTypes";
import { withHosts } from "../storybook/withHosts";
import { createEditorModel } from "../storybook/editorModel";
import { SampleResultTable, SampleSqlView } from "../storybook/SampleViews";
import { Window } from "../storybook/Window";
import { leaf, splitLeaf } from "../internal/panes";
import { EditorArea, type EditorAreaProps } from "./EditorArea";
import { SAMPLE_TABS } from "./stories-data";
import type { EditorTab } from "./types";

const view = (t: EditorTab) => (t.kind === "console" ? <SampleSqlView /> : t.kind === "table" ? <SampleResultTable /> : undefined);

const meta = {
  title: "Datum/Shell/EditorArea",
  component: EditorArea,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "fullscreen",
    docs: {
      story: { inline: false, iframeHeight: 420 },
      description: {
        component:
          "The editor island: tab strips over a split pane tree. The host passes the tabs (`EditorTab[]`), the `PaneTree` and the active tab per pane, and gets back " +
          "activate, close, unpin, move, drop and split-ratio callbacks; the tab menu offers Split Right / Split Down. `renderView(tab)` draws each tab's content, and every view stays mounted " +
          "while tabs switch or panes split (the view pool), so editors keep their state. Without tabs it shows the empty hints, or `empty`.",
      },
    },
  },
  args: { tabs: SAMPLE_TABS, tree: leaf("p1") },
  argTypes: {
    ...docOnly(["tabs", "tree", "activeIds", "ratios", "renderView", "empty", "tabMenu", "tabsActions"]),
    focusedPane: { control: false },
  },
  render: (args: EditorAreaProps) => {
    const model = createEditorModel();
    return (
      <Window height="100vh">
        <div style={{ flex: 1, display: "grid", "grid-template": "minmax(0, 1fr) / minmax(0, 1fr)", padding: "3px", "min-height": 0, background: "var(--dg-window-bg)" }}>
          <EditorArea {...args} {...model.props()} renderView={view} />
        </div>
      </Window>
    );
  },
} satisfies Meta<EditorAreaProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "Tabs with pin, modified dot, close, reorder by drag and a context menu with Split Right / Split Down." } } },
};

export const SplitRight: Story = {
  parameters: { docs: { description: { story: "Two panes side by side, each with its own strip; drag a tab from one strip to the other." } } },
  render: () => {
    const tabs = SAMPLE_TABS.map((t, i) => ({ ...t, pane: i < 2 ? "p1" : "p2" }));
    const model = createEditorModel(tabs, splitLeaf(leaf("p1"), "p1", "right", "p2", "s1"));
    return (
      <Window>
        <div style={{ flex: 1, display: "grid", "grid-template": "minmax(0, 1fr) / minmax(0, 1fr)", padding: "3px", "min-height": 0, background: "var(--dg-window-bg)" }}>
          <EditorArea {...model.props()} renderView={view} />
        </div>
      </Window>
    );
  },
};

export const SplitDown: Story = {
  parameters: { docs: { description: { story: "Two panes stacked; drag the gap to change the ratio." } } },
  render: () => {
    const tabs = SAMPLE_TABS.map((t, i) => ({ ...t, pane: i < 1 ? "p1" : "p2" }));
    const model = createEditorModel(tabs, splitLeaf(leaf("p1"), "p1", "down", "p2", "s1"));
    return (
      <Window>
        <div style={{ flex: 1, display: "grid", "grid-template": "minmax(0, 1fr) / minmax(0, 1fr)", padding: "3px", "min-height": 0, background: "var(--dg-window-bg)" }}>
          <EditorArea {...model.props()} renderView={view} />
        </div>
      </Window>
    );
  },
};

export const Empty: Story = {
  parameters: { docs: { description: { story: "No tab open: the empty hints (or whatever the host passes as `empty`)." } } },
  render: () => {
    const model = createEditorModel([]);
    return (
      <Window>
        <div style={{ flex: 1, display: "grid", "grid-template": "minmax(0, 1fr) / minmax(0, 1fr)", padding: "3px", "min-height": 0, background: "var(--dg-window-bg)" }}>
          <EditorArea {...model.props()} />
        </div>
      </Window>
    );
  },
};

export const DefaultPlaceholderViews: Story = {
  parameters: { docs: { description: { story: "Without `renderView` every tab shows the placeholder naming its kind." } } },
  render: () => {
    const model = createEditorModel();
    return (
      <Window>
        <div style={{ flex: 1, display: "grid", "grid-template": "minmax(0, 1fr) / minmax(0, 1fr)", padding: "3px", "min-height": 0, background: "var(--dg-window-bg)" }}>
          <EditorArea {...model.props()} />
        </div>
      </Window>
    );
  },
};
