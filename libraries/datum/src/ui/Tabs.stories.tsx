import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { createSignal } from "solid-js";
import { fn } from "storybook/test";
import { configureDatum } from "../internal/settings";
import { withHosts } from "../storybook/withHosts";
import { type TabItem, Tabs, type TabsProps } from "./Tabs";
import { ActionButton } from "./ActionButton";
import { openMenu } from "./Menu";

const EDITOR_TABS: TabItem[] = [
  { id: "console", title: "console [shop]", icon: "dg/console", closeable: true },
  { id: "orders", title: "orders", icon: "dg/table", closeable: true, modified: true },
  { id: "customers", title: "customers", icon: "dg/table", closeable: true, pinned: true },
  { id: "ddl", title: "orders DDL", icon: "dg/ddl-dbms", closeable: true },
];

/** Stateful wrapper: selecting, closing and reordering work like in the app. */
function Stateful(props: TabsProps) {
  const [items, setItems] = createSignal(props.items);
  const [active, setActive] = createSignal(props.active ?? props.items[0]?.id);
  return (
    <div style={{ width: "560px", background: "var(--dg-window-bg)" }}>
      <Tabs
        {...props}
        items={items()}
        active={active()}
        onSelect={(id) => {
          setActive(id);
          props.onSelect?.(id);
        }}
        onClose={(id) => {
          props.onClose?.(id);
          const i = items().findIndex((t) => t.id === id);
          setItems((l) => l.filter((t) => t.id !== id));
          if (active() === id) setActive(items()[i + 1]?.id ?? items()[i - 1]?.id);
        }}
        onUnpin={(id) => setItems((l) => l.map((t) => (t.id === id ? { ...t, pinned: false } : t)))}
        onReorder={(from, to) => {
          props.onReorder?.(from, to);
          setItems((l) => {
            const n = [...l];
            const [m] = n.splice(from, 1);
            n.splice(to, 0, m);
            return n;
          });
        }}
        onContextMenu={(id, e) => openMenu([{ label: "Close" }, { label: "Close Other Tabs" }, { type: "separator" }, { label: "Pin Tab" }], { x: e.clientX, y: e.clientY })}
      />
    </div>
  );
}

const meta = {
  title: "Datum/Navigation/Tabs",
  component: Tabs,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The Islands tab strip in three variants: `editor` (pill tabs with icon, close, pin and modified dot), `result` (the Database Output header) and `dialog` (text pills for dialog pages). " +
          "It is a `role=\"tablist\"` of `role=\"tab\"` items with `aria-selected`. Click selects, the x or a middle click closes, drag reorders (`onReorder`), right-click asks the host for a menu. " +
          "When the tabs do not fit, the strip scrolls and a chevron lists the hidden ones (`onShowHidden`). The component is controlled: the host keeps `items` and `active`.",
      },
    },
  },
  args: { variant: "editor", items: EDITOR_TABS, active: "console", onSelect: fn(), onClose: fn(), onReorder: fn() },
  argTypes: {
    variant: { control: "inline-radio", options: ["editor", "result", "dialog"] },
    items: { control: "object" },
    active: { control: "text" },
    trailing: { control: false },
    class: { control: false },
  },
  render: (args) => <Stateful {...args} />,
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "Editor tabs: click, close with the x, drag to reorder, right-click for a menu." } } },
};

export const Variants: Story = {
  parameters: { docs: { description: { story: "`editor`, `result` (pills without the strip border) and `dialog` (text pills)." } } },
  render: (args) => (
    <div style={{ display: "flex", "flex-direction": "column", gap: "16px" }}>
      <Stateful {...args} variant="editor" items={EDITOR_TABS} active="console" />
      <Stateful
        {...args}
        variant="result"
        items={[
          { id: "out", title: "Output", closeable: false },
          { id: "r1", title: "orders 1", icon: "dg/table", closeable: true },
          { id: "r2", title: "revenue 2", icon: "dg/table", closeable: true },
        ]}
        active="r1"
      />
      <Stateful
        {...args}
        variant="dialog"
        items={[
          { id: "general", title: "General" },
          { id: "options", title: "Options" },
          { id: "ssh", title: "SSH/SSL" },
          { id: "schemas", title: "Schemas" },
        ]}
        active="general"
      />
    </div>
  ),
};

export const PinnedAndModified: Story = {
  parameters: { docs: { description: { story: "Pinned tabs show a pin instead of the x; a modified tab shows a dot until the pointer is over it." } } },
  args: {
    items: [
      { id: "a", title: "customers", icon: "dg/table", closeable: true, pinned: true },
      { id: "b", title: "orders", icon: "dg/table", closeable: true, modified: true },
      { id: "c", title: "products", icon: "dg/table", closeable: true },
      { id: "d", title: "scratch.sql", icon: "sql-file", closeable: true, modified: true, pinned: true },
    ],
    active: "b",
  },
};

export const TintedByDataSource: Story = {
  parameters: { docs: { description: { story: "Tabs tinted with their data source color (`color`); needs `configureDatum({ dataSourceColors: true })`." } } },
  render: (args) => {
    configureDatum({ dataSourceColors: true });
    return <Stateful {...args} />;
  },
  args: {
    items: [
      { id: "a", title: "prod console", icon: "dg/console", closeable: true, color: "#e5534b" },
      { id: "b", title: "staging console", icon: "dg/console", closeable: true, color: "#e0a030" },
      { id: "c", title: "local console", icon: "dg/console", closeable: true, color: "#4caf7a" },
    ],
    active: "b",
  },
};

export const Overflow: Story = {
  parameters: { docs: { description: { story: "More tabs than fit: the strip scrolls and the chevron lists the tabs that are cut off." } } },
  render: (args) => {
    const items = Array.from({ length: 14 }, (_, i) => ({ id: "t" + i, title: ["customers", "orders", "order_items", "products", "invoices", "payments"][i % 6] + (i > 5 ? ` ${i}` : ""), icon: "dg/table", closeable: true }));
    return (
      <div style={{ width: "460px", background: "var(--dg-window-bg)" }}>
        <Tabs
          {...args}
          items={items}
          active="t12"
          onSelect={() => {}}
          onShowHidden={(ids, anchor) => openMenu(ids.map((id) => ({ label: items.find((t) => t.id === id)!.title })), { anchor, compact: true })}
          trailing={<ActionButton icon="more-vertical" title="Tabs Actions" />}
        />
      </div>
    );
  },
};
