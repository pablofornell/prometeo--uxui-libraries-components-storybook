// The subset of the app's api/types.ts (src/api/types.ts, which mirrors the Rust structs of dbcore) that the grid and
// editor parts use: the value of a cell, the dialect, a database object reference and a row change. Same shapes.

/**
 * A single value of a result grid. `null` is SQL NULL.
 *  - integers fit in a JSON number when |v| <= 2^53, otherwise they are strings;
 *  - numeric/decimal/money are always strings;
 *  - floats are numbers (NaN/Infinity are strings);
 *  - binary values are `{ $bin: "<hex preview>", len: <total bytes>, truncated?: true }`;
 *  - PG arrays are JSON arrays; everything else is the server's text rendering.
 */
export type Cell = null | boolean | number | string | Cell[] | { [key: string]: Cell };

export type Driver = "postgres" | "mysql" | "sqlite" | "oracle";

export type NodeKind =
  | "dataSource"
  | "database"
  | "schema"
  | "folder"
  | "table"
  | "view"
  | "materializedView"
  | "package"
  | "synonym"
  | "column"
  | "primaryKey"
  | "foreignKey"
  | "index"
  | "uniqueKey"
  | "check"
  | "trigger"
  | "routine"
  | "function"
  | "procedure"
  | "sequence"
  | "role"
  | "tablespace"
  | "extension"
  | "user";

/** Reference to a database object (DDL, table data, editing). */
export interface ObjectRef {
  /** PG schema, MySQL database or SQLite schema (`main`). */
  schema?: string | null;
  name: string;
  kind: NodeKind;
  /** Parent table for columns, indexes, constraints and triggers. */
  table?: string | null;
  /** Identity arguments for (overloaded) PG routines, e.g. `integer, text`. */
  signature?: string | null;
}

export interface ColumnMeta {
  name: string;
  typeName: string;
  nullable: boolean;
  isPk: boolean;
  /** `schema.table` when the column is known to come from a single table. */
  tableRef: string | null;
  /** Default expression of the column; only the columns of a table page carry it (`SET col = DEFAULT` on SQLite needs it). */
  default?: string | null;
}

export type ChangeKind = "update" | "insert" | "delete";

/**
 * One edited row.
 *  - `key`: column -> original value identifying the row (PK columns, or every column's original
 *    value when the table has no PK). Ignored for inserts.
 *  - `values`: column -> new value (update/insert). `{ $default: true }` inserts DEFAULT.
 *    Binary values may be sent as `{ $bin: "<hex>" }`.
 */
export interface RowChange {
  kind: ChangeKind;
  key?: Record<string, Cell>;
  values?: Record<string, Cell>;
  /** `ResultSet.rowLocators[i]` of the edited row (tables without PK); then `key` is ignored. */
  rowLocator?: Cell;
}
