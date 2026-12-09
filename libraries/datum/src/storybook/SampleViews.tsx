/**
 * Static stand-ins for the parts of the IDE that live outside this library (the SQL editor, the result grid, the log):
 * they only paint the real editor / grid tokens, so the Workbench story looks like the app. Stories only.
 */
import { For, type JSX } from "solid-js";

type Tok = [kind: "kw" | "str" | "num" | "cm" | "id" | "col" | "fn" | "op", text: string];
const SQL: Tok[][] = [
  [["cm", "-- revenue per country, last 30 days"]],
  [["kw", "select "], ["id", "c"], ["op", "."], ["col", "country"], ["op", ", "], ["fn", "count"], ["op", "("], ["kw", "distinct "], ["id", "o"], ["op", "."], ["col", "id"], ["op", ") "], ["kw", "as "], ["id", "orders"], ["op", ","]],
  [["id", "       "], ["fn", "sum"], ["op", "("], ["id", "o"], ["op", "."], ["col", "total"], ["op", ") "], ["kw", "as "], ["id", "revenue"]],
  [["kw", "from "], ["id", "orders o"]],
  [["kw", "  join "], ["id", "customers c "], ["kw", "on "], ["id", "c"], ["op", "."], ["col", "id"], ["op", " = "], ["id", "o"], ["op", "."], ["col", "customer_id"]],
  [["kw", "where "], ["id", "o"], ["op", "."], ["col", "placed_at"], ["op", " >= "], ["fn", "now"], ["op", "() - "], ["kw", "interval "], ["str", "'30 days'"]],
  [["kw", "  and "], ["id", "o"], ["op", "."], ["col", "status"], ["op", " <> "], ["str", "'cancelled'"]],
  [["kw", "group by "], ["num", "1"]],
  [["kw", "order by "], ["id", "revenue "], ["kw", "desc"]],
  [["kw", "limit "], ["num", "50"], ["op", ";"]],
];
const COLOR: Record<Tok[0], string> = {
  kw: "var(--dg-editor-keyword)",
  str: "var(--dg-editor-string)",
  num: "var(--dg-editor-number)",
  cm: "var(--dg-editor-line-comment)",
  id: "var(--dg-editor-identifier)",
  col: "var(--dg-editor-field)",
  fn: "var(--dg-editor-function-call)",
  op: "var(--dg-editor-operator)",
};

/** A read-only look-alike of the SQL editor: gutter, caret row, token colors. */
export function SampleSqlView(): JSX.Element {
  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        overflow: "auto",
        background: "var(--dg-editor-bg)",
        color: "var(--dg-editor-fg)",
        font: "var(--dg-editor-font-size) / var(--dg-editor-line-pitch) var(--dg-font-mono)",
        "user-select": "text",
        "white-space": "pre",
      }}
    >
      <div style={{ "text-align": "right", padding: "4px 12px 0 14px", color: "var(--dg-editor-line-number)", background: "var(--dg-editor-gutter-bg)" }}>
        <For each={SQL}>{(_, i) => <div style={i() === 5 ? { color: "var(--dg-editor-line-number-current)" } : undefined}>{i() + 1}</div>}</For>
      </div>
      <div style={{ padding: "4px 0 0", flex: 1 }}>
        <For each={SQL}>
          {(line, i) => (
            <div style={{ background: i() === 5 ? "var(--dg-editor-caret-row)" : undefined, "padding-right": "16px" }}>
              <For each={line}>{([k, t]) => <span style={{ color: COLOR[k] }}>{t}</span>}</For>
              {line.length ? "" : " "}
            </div>
          )}
        </For>
      </div>
    </div>
  );
}

const ROWS: [string, string, string][] = [
  ["DE", "1 284", "182 940.15"],
  ["ES", "1 107", "151 220.80"],
  ["FR", "962", "133 415.00"],
  ["IT", "801", "98 760.45"],
  ["PT", "455", "52 031.90"],
  ["NL", "398", "47 880.25"],
];

/** A look-alike of the result grid (header, row numbers, right-aligned numbers). */
export function SampleResultTable(): JSX.Element {
  const cell = { padding: "0 10px", "min-width": "130px", height: "24px", "line-height": "24px", "border-right": "1px solid var(--dg-grid-line)", "border-bottom": "1px solid var(--dg-grid-line)" } as const;
  return (
    <div style={{ flex: 1, overflow: "auto", background: "var(--dg-grid-bg)", color: "var(--dg-grid-fg)" }}>
      <table style={{ "border-collapse": "collapse", font: "var(--dg-font-size) var(--dg-font-ui)", "min-width": "560px" }}>
        <thead>
          <tr style={{ color: "var(--dg-grid-header-fg)", "text-align": "left" }}>
            <th style={{ ...cell, width: "36px", "font-weight": 400 }} />
            <th style={{ ...cell, "font-weight": 400 }}>country</th>
            <th style={{ ...cell, "font-weight": 400, "text-align": "right" }}>orders</th>
            <th style={{ ...cell, "font-weight": 400, "text-align": "right" }}>revenue</th>
          </tr>
        </thead>
        <tbody>
          <For each={ROWS}>
            {([c, o, r], i) => (
              <tr style={{ background: i() === 1 ? "var(--dg-grid-current-row-bg)" : undefined }}>
                <td style={{ ...cell, color: "var(--dg-grid-row-number-fg)", "text-align": "right" }}>{i() + 1}</td>
                <td style={cell}>{c}</td>
                <td style={{ ...cell, "text-align": "right" }}>{o}</td>
                <td style={{ ...cell, "text-align": "right" }}>{r}</td>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    </div>
  );
}

const LOG = [
  "[2026-12-09 09:14:02] [postgres@localhost] connected (PostgreSQL 16.4, 38 ms)",
  "[2026-12-09 09:14:20] select c.country, count(distinct o.id) as orders, … limit 50",
  "[2026-12-09 09:14:20] 6 rows retrieved starting from 1 in 42 ms (execution: 31 ms, fetching: 11 ms)",
];

export function SampleOutputLog(): JSX.Element {
  return (
    <div style={{ flex: 1, overflow: "auto", padding: "8px 12px", font: "12px / 18px var(--dg-font-mono)", color: "var(--dg-text)", "user-select": "text" }}>
      <For each={LOG}>{(l) => <div>{l}</div>}</For>
    </div>
  );
}
