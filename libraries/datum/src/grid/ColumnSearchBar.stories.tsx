import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { createSignal } from "solid-js";
import { fn } from "storybook/test";
import { CUSTOMER_COLUMNS } from "../storybook/shopData";
import { GridBox } from "../storybook/GridBox";
import { keepDocsScroll } from "../storybook/keepDocsScroll";
import { withHosts } from "../storybook/withHosts";
import { showOsd } from "../ui/Osd";
import { ColumnSearchBar, MatchedText } from "./ColumnSearchBar";
import { matchColumns } from "./columnSearch";

const meta = {
  title: "Datum/Grid/ColumnSearchBar",
  component: ColumnSearchBar,
  tags: ["autodocs"],
  decorators: [withHosts, keepDocsScroll],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Find Column: a speed-search field that narrows the grid to the columns whose name matches, with the `shown of total` count. " +
          "Enter / Down and Shift+Enter / Up step through the shown columns, Esc closes. `MatchedText` paints the matched ranges of a column name; `matchColumns` (in `columnSearch.ts`) does the matching.",
      },
    },
  },
  args: { query: "at", shown: 0, total: CUSTOMER_COLUMNS.length, onQuery: fn(), onStep: fn(), onClose: fn() },
  argTypes: { query: { control: "text" }, shown: { control: false }, total: { control: false } },
  render: (args) => {
    const [q, setQ] = createSignal(args.query);
    const names = CUSTOMER_COLUMNS.map((c) => c.name);
    const matches = () => matchColumns(CUSTOMER_COLUMNS, names.map((_, i) => i), q());
    return (
      <GridBox width="min(640px, 100%)">
        <ColumnSearchBar
          query={q()}
          shown={matches().length}
          total={names.length}
          onQuery={(v) => (setQ(v), args.onQuery(v))}
          onStep={(d) => (showOsd(d > 0 ? "Next column" : "Previous column"), args.onStep(d))}
          onClose={() => (showOsd("Close"), args.onClose())}
        />
        <div style={{ padding: "8px 14px", display: "flex", "flex-wrap": "wrap", gap: "6px 18px", font: "13px var(--dg-font-mono)" }}>
          {names.map((n, i) => {
            const m = () => matches().find((x) => x.ci === i);
            return (
              <span style={{ opacity: m() ? 1 : 0.35 }}>
                <MatchedText text={n} ranges={m()?.ranges} />
              </span>
            );
          })}
        </div>
      </GridBox>
    );
  },
} satisfies Meta<typeof ColumnSearchBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "Type to narrow the columns of `customers`; the list below shows what the grid keeps." } } },
};

export const NoMatch: Story = {
  args: { query: "zzz" },
  parameters: { docs: { description: { story: "No column matches: `0 of 11`." } } },
};
