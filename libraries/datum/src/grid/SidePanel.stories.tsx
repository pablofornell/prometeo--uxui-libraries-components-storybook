import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { createSignal } from "solid-js";
import { fn } from "storybook/test";
import { docOnly } from "../storybook/argTypes";
import { GridBox } from "../storybook/GridBox";
import { PRODUCT_COLUMNS, TABLES } from "../storybook/shopData";
import { withHosts } from "../storybook/withHosts";
import { showOsd } from "../ui/Osd";
import { computeAggregates } from "./aggregates";
import { editText } from "./format";
import { SidePanel, type SideDock } from "./SidePanel";
import type { GridColumn, SideTab } from "./types";

const row = [...TABLES.products.row(6)];
const iconClass = (c: GridColumn) => (c.isPk ? "k-pk" : c.isFk ? "k-fk" : c.nullable === false ? "k-nn" : "k-col");
const prices = Array.from({ length: 40 }, (_, i) => Number(TABLES.products.row(i)[4]));

const meta = {
  title: "Datum/Grid/SidePanel",
  component: SidePanel,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      story: { inline: false, iframeHeight: 520 },
      description: {
        component:
          "The grid's docked side panel (Record View, Ctrl+Shift+Enter) with three tabs: Record (one editable field per column of the current row), Value (the active cell in a text area) " +
          "and Aggregates (count, sum, min, max, average, median of the selection). It docks right or bottom from its gear menu, shows the record in one or two columns and resizes from its edge. " +
          "The panel holds no data: the grid passes accessors (`fieldText`, `valueText`, `aggregates`, ...) and gets the edits back through `onCommitField` / `onCommitValue`.",
      },
    },
  },
  args: {
    tab: "record",
    dock: "right",
    twoColumns: false,
    size: 360,
    columns: PRODUCT_COLUMNS,
    fieldCols: PRODUCT_COLUMNS.map((_, i) => i),
    nullText: "<null>",
    onTab: fn(),
    onDock: fn(),
    onTwoColumns: fn(),
    onClose: fn(),
    onSize: fn(),
    activeCol: () => 2,
    hasRecord: () => true,
    fieldText: () => "",
    fieldIsNull: () => false,
    fieldEditable: () => true,
    iconClass,
    onFocusField: fn(),
    onCommitField: fn(),
    onExpandField: fn(),
    valueTitle: () => "",
    valueText: () => "",
    valueEditable: () => true,
    onCommitValue: fn(),
    aggregates: () => computeAggregates(prices, prices.length, prices.length, 1),
    onFocusGrid: fn(),
  },
  argTypes: {
    tab: { control: "inline-radio", options: ["record", "value", "aggregates"] },
    dock: { control: "inline-radio", options: ["right", "bottom"] },
    ...docOnly(["columns", "fieldCols", "activeCol", "hasRecord", "fieldText", "fieldIsNull", "fieldEditable", "iconClass", "valueTitle", "valueText", "valueEditable", "aggregates"]),
  },
  render: (args) => {
    const [tab, setTab] = createSignal<SideTab>(args.tab);
    const [dock, setDock] = createSignal<SideDock>(args.dock);
    const [two, setTwo] = createSignal(args.twoColumns);
    const [size, setSize] = createSignal(args.size);
    const [active, setActive] = createSignal<number | null>(2);
    const [values, setValues] = createSignal(row);
    return (
      <GridBox height="480px" width="min(900px, 100%)" row={dock() === "right"}>
        <div style={{ flex: 1, padding: "10px", color: "var(--dg-text-secondary)", font: "13px var(--dg-font-ui)" }}>(grid)</div>
        <SidePanel
          {...args}
          tab={tab()}
          onTab={(t) => (setTab(t), args.onTab(t))}
          dock={dock()}
          onDock={(d) => (setDock(d), args.onDock(d))}
          twoColumns={two()}
          onTwoColumns={(on) => (setTwo(on), args.onTwoColumns(on))}
          size={size()}
          onSize={setSize}
          onClose={() => (showOsd("Close Record View"), args.onClose())}
          activeCol={active}
          fieldText={(ci) => editText(values()[ci])}
          fieldIsNull={(ci) => values()[ci] === null}
          fieldEditable={(ci) => !["image", "id"].includes(PRODUCT_COLUMNS[ci].name)}
          onFocusField={setActive}
          onCommitField={(ci, t) => setValues((v) => v.map((x, i) => (i === ci ? t : x)))}
          onExpandField={(ci) => showOsd(`Value Editor: ${PRODUCT_COLUMNS[ci].name}`)}
          valueTitle={() => (active() === null ? "" : PRODUCT_COLUMNS[active()!].name)}
          valueText={() => (active() === null ? "" : editText(values()[active()!]))}
          onCommitValue={(t) => active() !== null && setValues((v) => v.map((x, i) => (i === active() ? t : x)))}
        />
      </GridBox>
    );
  },
} satisfies Meta<typeof SidePanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "The Record tab of a product row, with jsonb, bytea and NULL fields." } } },
};

export const ValueTab: Story = {
  args: { tab: "value" },
  parameters: { docs: { description: { story: "The Value tab: the active cell (`name`) in a text area." } } },
};

export const AggregatesTab: Story = {
  args: { tab: "aggregates" },
  parameters: { docs: { description: { story: "Aggregates of 40 selected prices." } } },
};

export const BottomTwoColumns: Story = {
  args: { dock: "bottom", twoColumns: true, size: 260 },
  parameters: { docs: { description: { story: "Docked at the bottom, with the record in two columns." } } },
};
