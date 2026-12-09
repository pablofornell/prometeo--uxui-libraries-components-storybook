import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { type Component, createSignal, type JSX } from "solid-js";
import { fn } from "storybook/test";
import { docOnly } from "../storybook/argTypes";
import { configureDatum } from "../internal/settings";
import { ORDERS_DDL, SAMPLE_SQL, SHOP_SCHEMA, longScript } from "../storybook/shopData";
import { withHosts } from "../storybook/withHosts";
import { notify } from "../ui/Notification";
import { showOsd } from "../ui/Osd";
import { SqlEditor } from "./SqlEditor";
import type { Dialect } from "./split";
import type { EditorError, ExecMark, ExecuteRequest, NavHandlers } from "./types";

interface Args {
  dialect: Dialect;
  value: string;
  withSchema: boolean;
  readOnly: boolean;
  statementFrame: boolean;
  stripe: boolean;
  gutter: boolean;
  lineNumbers: boolean;
  fontSize: number;
  keywordCase: "keep" | "upper" | "lower";
  onExecute?: (r: ExecuteRequest) => void;
  onCaretChange?: (line: number, col: number) => void;
}

/** SqlEditor props the stories set in their render functions: documented in the table, no control. */
const EDITOR_PROPS = [
  "onChange", "schema", "defaultSchema", "sourceLabel", "errors", "execMarks", "onCustomizeExecution", "onEscape", "lineHeight", "wheelZoom",
  "singleLine", "onSubmit", "placeholder", "scopeTable", "autofocus", "class", "navigate", "intentions", "ref",
] as const;

/** The editor fills a bounded frame (it is `height: 100%` in the app's editor tab). */
const Frame = (props: { children: JSX.Element; height?: string }) => (
  <div style={{ height: props.height ?? "100vh", display: "flex", "flex-direction": "column", "min-height": 0, background: "var(--dg-editor-bg)" }}>{props.children}</div>
);

const nav: NavHandlers = {
  goTo: (t) => showOsd(`Go to ${t.schema}.${t.name}${t.column ? "." + t.column.name : ""}`),
  quickDoc: (t) => notify({ kind: "info", title: `${t.kind} ${t.schema}.${t.name}`, body: t.column ? `${t.column.name} ${t.column.type}` : "Quick documentation is the host's popup.", timeout: 3000 }),
  selectInExplorer: (t) => showOsd(`Select ${t.name} in the explorer`),
  findUsages: (t) => showOsd(`Find usages of ${t.schema}.${t.name}`),
};

const showExecute = (r: ExecuteRequest) => notify({ kind: "info", title: `Execute (${r.source})`, body: r.sql.length > 160 ? r.sql.slice(0, 160) + "…" : r.sql, timeout: 4000 });

/** Offset of the n-th occurrence (0-based) of `needle`. */
const at = (text: string, needle: string, n = 0) => {
  let i = -1;
  for (let k = 0; k <= n; k++) i = text.indexOf(needle, i + 1);
  return i;
};

const meta = {
  title: "Datum/Editor/SqlEditor",
  // The stories drive the editor through sample args (schema on / off, settings); the cast lets autodocs show SqlEditor's props table.
  component: SqlEditor as unknown as Component<Args>,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "fullscreen",
    docs: {
      story: { inline: false, iframeHeight: 480 },
      description: {
        component:
          "The SQL console editor: CodeMirror 6 with DataGrip's look and behaviour for PostgreSQL, MySQL, SQLite and Oracle. It splits the script into statements, frames the one at the caret " +
          "and runs it with Ctrl+Enter (`onExecute`; the host executes and reports back with `errors` and `execMarks` in the gutter). Given a `SchemaSnapshot` it completes tables, columns and " +
          "routines (Ctrl+Space), flags unresolved names, offers intentions (Alt+Enter) and navigates (Ctrl+B, Ctrl+Q). It also has Reformat (Ctrl+Alt+L), live templates, search and replace " +
          "(Ctrl+F / Ctrl+R), a context menu, Ctrl+wheel zoom, and read-only and single-line modes. Font, keyword case and line numbers come from `configureDatum`.",
      },
    },
  },
  args: {
    dialect: "postgres",
    value: SAMPLE_SQL.postgres,
    withSchema: true,
    readOnly: false,
    statementFrame: true,
    stripe: true,
    gutter: true,
    lineNumbers: true,
    fontSize: 13,
    keywordCase: "upper",
    onExecute: fn(),
    onCaretChange: fn(),
  },
  argTypes: {
    ...docOnly(EDITOR_PROPS),
    dialect: { control: "select", options: ["postgres", "mysql", "sqlite", "oracle"] },
    value: { control: "text" },
    fontSize: { control: { type: "range", min: 8, max: 24, step: 1 } },
    withSchema: { control: "boolean", description: "Pass the sample shop `SchemaSnapshot` (completion, inspections, navigation).", table: { category: "Story" } },
    keywordCase: { control: "inline-radio", options: ["keep", "upper", "lower"], description: "`configureDatum({ sqlKeywordCase })`, applied by completion and Reformat.", table: { category: "Story" } },
  },
  render: (args: Args) => {
    configureDatum({ editorFontSize: args.fontSize, sqlKeywordCase: args.keywordCase, editorLineNumbers: args.lineNumbers });
    const [text, setText] = createSignal(args.value);
    return (
      <Frame>
        <SqlEditor
          value={text()}
          onChange={setText}
          dialect={args.dialect}
          schema={args.withSchema ? SHOP_SCHEMA : undefined}
          defaultSchema="public"
          sourceLabel="postgres@localhost"
          readOnly={args.readOnly}
          statementFrame={args.statementFrame}
          stripe={args.stripe}
          gutter={args.gutter}
          onExecute={(r) => (showExecute(r), args.onExecute?.(r))}
          onCaretChange={args.onCaretChange}
          navigate={nav}
          intentions={{ refreshSchema: () => showOsd("Refresh schema") }}
          autofocus
        />
      </Frame>
    );
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "A PostgreSQL console with the shop schema: Ctrl+Space completes tables, columns and routines; Ctrl+Enter executes the statement at the caret." } } },
};

export const MySql: Story = {
  name: "MySQL",
  args: { dialect: "mysql", value: SAMPLE_SQL.mysql },
  parameters: { docs: { description: { story: "MySQL: backtick identifiers, `INTERVAL 7 DAY`, `ON DUPLICATE KEY UPDATE`." } } },
};

export const Sqlite: Story = {
  name: "SQLite",
  args: { dialect: "sqlite", value: SAMPLE_SQL.sqlite },
  parameters: { docs: { description: { story: "SQLite: `date('now', '-14 days')` and a `PRAGMA`." } } },
};

export const Oracle: Story = {
  args: { dialect: "oracle", value: SAMPLE_SQL.oracle },
  parameters: { docs: { description: { story: "Oracle: `FETCH FIRST` and a PL/SQL block ended by `/`." } } },
};

export const Inspections: Story = {
  parameters: { docs: { description: { story: "Inspections against the schema: `custmers` and `o.totl` are unresolved (wavy underline, stripe marks, the widget at the top right)." } } },
  args: {
    value: `select o.id, o.totl, c.email
from orders o
         join custmers c on c.id = o.customer_id
where o.status = 'paid';
`,
  },
};

export const ErrorsAndExecMarks: Story = {
  parameters: { docs: { description: { story: "After a run: checks with timings on the first statements, a spinner on the running one and a server error with its position on the last." } } },
  render: (args: Args) => {
    const sql = SAMPLE_SQL.postgres + "\nselect id, emial from customers where is_active;\n";
    const [text, setText] = createSignal(sql);
    const s1 = 0;
    const e1 = at(sql, ";") + 1;
    const s2 = at(sql, "-- top products");
    const e2 = at(sql, ";", 1) + 1;
    const s3 = at(sql, "update products");
    const e3 = at(sql, ";", 2) + 1;
    const s4 = at(sql, "select id, emial");
    const marks: ExecMark[] = [
      { from: s1, to: e1, status: "ok", ms: 994 },
      { from: s2, to: e2, status: "ok", ms: 38 },
      { from: s3, to: e3, status: "running", ms: 4200 },
      { from: s4, to: sql.length - 1, status: "error" },
    ];
    const errors: EditorError[] = [{ statementFrom: s4, position: "select id, ".length + 1, message: 'ERROR: column "emial" does not exist\n  Hint: Perhaps you meant to reference the column "customers.email".' }];
    return (
      <Frame>
        <SqlEditor
          value={text()}
          onChange={setText}
          dialect="postgres"
          schema={SHOP_SCHEMA}
          defaultSchema="public"
          execMarks={marks}
          errors={errors}
          onExecute={(r) => (showExecute(r), args.onExecute?.(r))}
          navigate={nav}
        />
      </Frame>
    );
  },
};

export const ReadOnly: Story = {
  parameters: { docs: { description: { story: "A DDL view: read-only, no statement frame." } } },
  args: {
    readOnly: true,
    statementFrame: false,
    value: ORDERS_DDL,
  },
};

export const SingleLine: Story = {
  parameters: { layout: "padded", docs: { description: { story: "The table editor's WHERE field: one line, Enter submits, completion scoped to `orders`." } } },
  render: () => {
    const [where, setWhere] = createSignal("status = 'shipped' and total > 100");
    return (
      <div style={{ width: "min(640px, 100%)", height: "28px", display: "flex", border: "1px solid var(--dg-border)", "border-radius": "4px", overflow: "hidden" }}>
        <SqlEditor
          value={where()}
          onChange={setWhere}
          dialect="postgres"
          schema={SHOP_SCHEMA}
          defaultSchema="public"
          scopeTable={{ schema: "public", name: "orders" }}
          singleLine
          placeholder="WHERE"
          onSubmit={() => showOsd(`WHERE ${where()}`)}
        />
      </div>
    );
  },
};

export const StatementFrame: Story = {
  args: { statementFrame: true, stripe: false },
  parameters: { docs: { description: { story: "The frame around the statement at the caret, without the error stripe; move the caret between statements." } } },
};

export const LongContent: Story = {
  args: { value: longScript() },
  parameters: { docs: { description: { story: "A 300-line maintenance script: DDL, a SQL function, updates, inserts and reports. Scroll, fold, Ctrl+Alt+L." } } },
};

export const CustomSettings: Story = {
  args: { fontSize: 16, keywordCase: "lower", lineNumbers: false },
  parameters: { docs: { description: { story: "Settings at work: a 16 px font, lower-case keywords after Reformat, no line numbers." } } },
};
