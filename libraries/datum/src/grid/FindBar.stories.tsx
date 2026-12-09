import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { createSignal } from "solid-js";
import { fn } from "storybook/test";
import { GridBox } from "../storybook/GridBox";
import { keepDocsScroll } from "../storybook/keepDocsScroll";
import { withHosts } from "../storybook/withHosts";
import { showOsd } from "../ui/Osd";
import { DEFAULT_FIND_OPTIONS, compileQuery, type FindOptions } from "./find";
import { FindBar } from "./FindBar";

const meta = {
  title: "Datum/Grid/FindBar",
  component: FindBar,
  tags: ["autodocs"],
  decorators: [withHosts, keepDocsScroll],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Find in the loaded rows (Ctrl+F in a grid): the query, Match Case / Words / Regex toggles, the funnel that hides rows without a match, previous / next and close. " +
          "Enter and Shift+Enter step through the matches, Esc closes; an invalid regular expression turns the field red with the `error` message. " +
          "The bar is presentational: the grid owns the matching (`find.ts`, `compileQuery`).",
      },
    },
  },
  args: {
    query: "shipped",
    options: DEFAULT_FIND_OPTIONS,
    filterRows: false,
    onQuery: fn(),
    onOptions: fn(),
    onFilterRows: fn(),
    onNext: fn(),
    onPrevious: fn(),
    onClose: fn(),
  },
  argTypes: { query: { control: "text" }, options: { control: "object" }, error: { control: false } },
  render: (args) => {
    const [q, setQ] = createSignal(args.query);
    const [o, setO] = createSignal<FindOptions>(args.options);
    const [f, setF] = createSignal(args.filterRows);
    const error = () => {
      const c = compileQuery(q(), o());
      return typeof c === "string" ? c : null;
    };
    return (
      <GridBox width="min(720px, 100%)">
        <FindBar
          query={q()}
          options={o()}
          filterRows={f()}
          error={error()}
          onQuery={(v) => (setQ(v), args.onQuery(v))}
          onOptions={(v) => (setO(v), args.onOptions(v))}
          onFilterRows={(v) => (setF(v), args.onFilterRows(v))}
          onNext={() => (showOsd("Next match"), args.onNext())}
          onPrevious={() => (showOsd("Previous match"), args.onPrevious())}
          onClose={() => (showOsd("Close"), args.onClose())}
        />
      </GridBox>
    );
  },
} satisfies Meta<typeof FindBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "A plain text query." } } },
};

export const RegexAndFilter: Story = {
  parameters: { docs: { description: { story: "Regex and Match Case on, rows without a match hidden." } } }, args: { query: "^(paid|shipped)$", options: { matchCase: true, regex: true, words: false }, filterRows: true } };

export const Error: Story = {
  parameters: { docs: { description: { story: "An invalid regular expression: the field turns red with the message." } } }, args: { query: "total > (100", options: { matchCase: false, regex: true, words: false } } };
