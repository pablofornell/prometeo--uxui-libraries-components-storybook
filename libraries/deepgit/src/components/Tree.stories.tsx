import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { fn } from "storybook/test";
import { withHosts } from "../storybook/withHosts";
import { BRANCH_TREE, type BranchNode } from "../storybook/data";
import { Badge } from "./Badge";
import { Icon } from "./Icon";
import { type MenuItem, openContextMenu } from "./Menu";
import { Tree, type TreeProps, createExpanded } from "./Tree";

type Props = TreeProps<BranchNode>;

const meta = {
  title: "DeepGit/Layout/Tree",
  component: Tree as unknown as (p: Props) => any,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Generic virtualized tree for branches, remotes, tags and file trees: only visible rows are in the DOM, so large trees stay fast. You supply `roots`, `getId`, `getChildren` and `renderNode` (which gets depth, expanded and hasChildren). Expansion is controlled (`expanded` / `onExpandedChange`; `createExpanded()` gives a ready signal) and so is selection (`selectedId` / `onSelect`). Optional indent guides, row height and indent. Keyboard: Up/Down/Home/End move, Right expands, Left collapses or goes to the parent, Enter calls `onActivate`; `onContextMenu` gets the node and event. Set `ariaLabel`.",
      },
    },
  },
  args: {
    guides: true,
    indent: 16,
    ariaLabel: "Branches",
    roots: BRANCH_TREE,
    getId: (n) => n.id,
    getChildren: (n) => n.kids,
    renderNode: (n) => <span>{n.label}</span>,
    expanded: new Set<string>(),
    onExpandedChange: () => {},
    onSelect: fn(),
    onActivate: fn(),
  },
  argTypes: {
    guides: { control: "boolean" },
    indent: { control: { type: "range", min: 8, max: 32, step: 1 } },
    rowHeight: { control: { type: "number" } },
    ariaLabel: { control: "text" },
    ...Object.fromEntries(
      ["roots", "expanded", "getId", "getChildren", "renderNode", "onExpandedChange", "selectedId", "onSelect", "onRowClick", "onActivate", "onContextMenu", "class", "rowClass", "rowStyle", "apiRef"].map((k) => [k, { table: { disable: true } }]),
    ),
  },
} satisfies Meta<Props>;

export default meta;
type Story = StoryObj<typeof meta>;

const box = { width: "320px", height: "392px", display: "flex", "flex-direction": "column", background: "var(--dg-island-bg)", "border-radius": "8px", overflow: "hidden", padding: "6px 0" } as const;

function Demo(props: { args: Partial<Props>; initial: string[]; roots?: BranchNode[]; menu?: boolean }) {
  const [expanded, ex] = createExpanded(props.initial);
  const [picked, setPicked] = createSignal<string | null>("feature/PAY-2318-refunds");
  const items: MenuItem[] = [{ label: "Checkout", icon: "checkout" }, { label: "Rename…", icon: "rename" }, { separator: true }, { label: "Delete", icon: "delete", danger: true }];
  return (
    <div style={box}>
      <Tree<BranchNode>
        {...(props.args as Props)}
        roots={props.roots ?? BRANCH_TREE}
        getId={(n) => n.id}
        getChildren={(n) => n.kids}
        expanded={expanded()}
        onExpandedChange={ex.set}
        selectedId={picked()}
        onSelect={(n, id) => {
          setPicked(id);
          props.args.onSelect?.(n, id);
        }}
        onActivate={(n, id) => props.args.onActivate?.(n, id)}
        onContextMenu={props.menu ? (_, e) => openContextMenu(e, items) : undefined}
        renderNode={(n, info) => (
          <>
            <Icon name={n.icon === "folder" && info.expanded ? "folderOpen" : n.icon} />
            <span class="dg-grow dg-ellipsis">{n.label}</span>
            {n.id === "feature/PAY-2318-refunds" && <Badge tone="accent">HEAD</Badge>}
            {info.hasChildren && !info.expanded && <Badge>{n.kids!.length}</Badge>}
          </>
        )}
      />
    </div>
  );
}

export const Playground: Story = {
  parameters: { docs: { description: { story: "Branches, remotes and tags, nested three levels with guides. Click a row, then use the arrow keys." } } },
  render: (args) => <Demo args={args} initial={["local", "feature", "feature/ui", "remote", "origin", "tags"]} />,
};

export const WithoutGuides: Story = {
  parameters: { docs: { description: { story: "`guides={false}`: indentation only." } } },
  args: { guides: false },
  render: (args) => <Demo args={args} initial={["local", "feature", "feature/ui"]} />,
};

export const CollapsedRoots: Story = {
  parameters: { docs: { description: { story: "Nothing expanded: each root shows its child count." } } },
  render: (args) => <Demo args={args} initial={[]} />,
};

export const WithContextMenu: Story = {
  parameters: { docs: { description: { story: "`onContextMenu` opens the menu for the right-clicked branch." } } },
  render: (args) => <Demo args={args} initial={["local", "feature"]} menu />,
};

export const WideIndent: Story = {
  parameters: { docs: { description: { story: "`indent={24}` and `rowHeight={30}` for a roomier tree." } } },
  args: { indent: 24, rowHeight: 30 },
  render: (args) => <Demo args={args} initial={["local", "feature", "feature/ui"]} />,
};
