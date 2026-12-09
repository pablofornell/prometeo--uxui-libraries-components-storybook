import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { For, createMemo } from "solid-js";
import { fn } from "storybook/test";
import { withHosts } from "../storybook/withHosts";
import { Highlighted, SpeedSearchField, createSpeedSearch, matchRanges } from "./SpeedSearch";

const TABLES = ["customers", "categories", "order_items", "orders", "payments", "products", "invoices", "employees", "departments"];

const meta = {
  title: "Datum/Primitives/SpeedSearch",
  component: SpeedSearchField,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Speed search, DataGrip's type-to-find for trees and lists. `createSpeedSearch()` collects the typed characters from the list's key handler (Backspace edits, Esc clears); " +
          "`SpeedSearchField` is the small field floated over the list that shows the query, turns red when nothing matches and has the filter-mode funnel; " +
          "`Highlighted` paints the matched ranges of a row label. The Tree uses all three.",
      },
    },
  },
  args: { query: "ord", noMatch: false, filterMode: false, onToggleFilter: fn() },
  argTypes: { query: { control: "text" }, class: { control: false } },
  render: (args) => (
    <div style={{ position: "relative", width: "260px", height: "60px" }}>
      <SpeedSearchField {...args} />
    </div>
  ),
} satisfies Meta<typeof SpeedSearchField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "The field alone, as it floats over a tree or list while you type." } } },
};

export const NoMatch: Story = {
  args: { query: "zzz", noMatch: true },
  parameters: { docs: { description: { story: "Nothing matches: the query turns red." } } },
};

export const FilterMode: Story = {
  args: { filterMode: true },
  parameters: { docs: { description: { story: "The funnel pressed: the list keeps only the matching rows." } } },
};

export const OnAList: Story = {
  parameters: { docs: { description: { story: "`createSpeedSearch` with `Highlighted`: click the list, type to highlight and narrow the matches, Esc clears." } } },
  render: () => {
    const s = createSpeedSearch();
    const hits = createMemo(() => TABLES.filter((t) => !s.active() || matchRanges(t, s.query())));
    return (
      <div
        tabindex={0}
        onKeyDown={(e) => s.handleKey(e) && e.preventDefault()}
        style={{ position: "relative", width: "260px", padding: "6px 0", background: "var(--dg-island-bg)", "border-radius": "10px", outline: "none", color: "var(--dg-text)" }}
      >
        <For each={hits()}>{(t) => <div style={{ padding: "0 12px", height: "24px", "line-height": "24px" }}><Highlighted text={t} query={s.query()} /></div>}</For>
        {s.active() && (
          <div style={{ position: "absolute", top: "-34px", left: 0 }}>
            <SpeedSearchField query={s.query()} noMatch={hits().length === 0} />
          </div>
        )}
      </div>
    );
  },
};
