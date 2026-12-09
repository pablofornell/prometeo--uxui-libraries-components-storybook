import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { createEffect, createSignal } from "solid-js";
import { fn } from "storybook/test";
import { withHosts } from "../storybook/withHosts";
import { createEditorModel } from "../storybook/editorModel";
import { SampleOutputLog, SampleSqlView } from "../storybook/SampleViews";
import { Window } from "../storybook/Window";
import { Tree } from "../ui/Tree";
import { EditorArea } from "./EditorArea";
import { ExplorerToolbarPlaceholder } from "./Placeholders";
import { AppFrame, Shell, type ShellProps } from "./Shell";
import { explorerLoader, explorerRoots } from "./stories-data";
import { ToolWindowPanel } from "./ToolWindowPanel";

const meta = {
  title: "Datum/Shell/Shell",
  component: Shell,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "fullscreen",
    docs: {
      story: { inline: false, iframeHeight: 560 },
      description: {
        component:
          "The island layout of the window body: a CSS grid with a left, a right and a bottom dock around the editor, separated by 5 px splitter gaps. " +
          "Sizes are props (`leftSize`, `rightSize`, `bottomSize`; 0 hides a dock) and dragging a gap reports `onResize(anchor, px)` / `onResizeEnd`, clamped so the editor keeps its minimum size. " +
          "`maximized` gives one dock the whole body. `AppFrame` is the `.dg-app` root that stacks the main toolbar, the body and the status bar.",
      },
    },
  },
  args: { leftSize: 300, rightSize: 0, bottomSize: 220, maximized: null, onResize: fn(), onResizeEnd: fn() },
  argTypes: {
    leftSize: { control: { type: "range", min: 0, max: 600, step: 10 } },
    rightSize: { control: { type: "range", min: 0, max: 600, step: 10 } },
    bottomSize: { control: { type: "range", min: 0, max: 500, step: 10 } },
    maximized: { control: "inline-radio", options: [null, "left", "right", "bottom"] },
    left: { control: false },
    right: { control: false },
    bottom: { control: false },
    children: { control: false },
  },
  render: (args: ShellProps) => {
    const model = createEditorModel();
    const [sizes, setSizes] = createSignal({ left: 0, right: 0, bottom: 0 });
    // the controls set the sizes, dragging a gap updates them
    createEffect(() => setSizes({ left: args.leftSize ?? 0, right: args.rightSize ?? 0, bottom: args.bottomSize ?? 0 }));
    return (
      <Window>
        <AppFrame>
          <Shell
            {...args}
            leftSize={sizes().left}
            rightSize={sizes().right}
            bottomSize={sizes().bottom}
            onResize={(a, px) => {
              setSizes((s) => ({ ...s, [a]: px }));
              args.onResize?.(a, px);
            }}
            left={
              <ToolWindowPanel id="explorer" title="Database Explorer" anchor="left" toolbar={<ExplorerToolbarPlaceholder />} maximized={args.maximized === "left"}>
                <Tree roots={explorerRoots()} loadChildren={explorerLoader(250)} initialExpanded={["ds", "db", "public"]} />
              </ToolWindowPanel>
            }
            right={
              <ToolWindowPanel id="files" title="Files" anchor="right" maximized={args.maximized === "right"}>
                <div class="dg-placeholder-center">Files</div>
              </ToolWindowPanel>
            }
            bottom={
              <ToolWindowPanel id="output" title="Database Output" anchor="bottom" maximized={args.maximized === "bottom"}>
                <SampleOutputLog />
              </ToolWindowPanel>
            }
          >
            <EditorArea {...model.props()} renderView={(t) => (t.kind === "console" ? <SampleSqlView /> : undefined)} />
          </Shell>
        </AppFrame>
      </Window>
    );
  },
} satisfies Meta<ShellProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "Left and bottom docks around the editor. Drag the gaps between the islands." } } },
};

export const AllThreeDocks: Story = {
  args: { rightSize: 260 },
  parameters: { docs: { description: { story: "Left, right and bottom docks." } } },
};

export const LeftDockOnly: Story = {
  args: { bottomSize: 0 },
  parameters: { docs: { description: { story: "A bottom size of 0 hides the bottom dock." } } },
};

export const MaximizedBottomWindow: Story = {
  args: { maximized: "bottom", bottomSize: 300 },
  parameters: { docs: { description: { story: "`maximized: \"bottom\"`: the output window takes the whole body." } } },
};

export const EditorOnly: Story = {
  args: { leftSize: 0, bottomSize: 0 },
  parameters: { docs: { description: { story: "No dock at all: the editor island fills the body." } } },
};
