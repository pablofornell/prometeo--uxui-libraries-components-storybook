/**
 * Sample data for the grid and editor stories: a small "shop" PostgreSQL schema (customers, products, orders,
 * order_items) with ints, numerics, text, timestamps, booleans, json, bytea (real PNG images), NULLs and foreign keys.
 * Every row is computed from its index with a seeded PRNG, so 100 000 rows cost nothing until they are drawn and a
 * story looks the same on every load. Stories only: the library barrel does not export it.
 */
import { bytesToBase64, bytesToHex } from "../grid/value/bytes";
import type { Cell, GridChange, GridColumn, GridNavigation } from "../grid/types";
import type { CellSource } from "../grid/value/types";
import type { SchemaSnapshot } from "../editor/types";
import type { Dialect } from "../editor/split";

// ---------------------------------------------------------------- PRNG

/** mulberry32: small, fast, good enough for sample data. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A PRNG for row `i` of table `salt` (independent of the order rows are drawn in). */
const rowRng = (salt: number, i: number) => mulberry32(Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(salt, 0x85ebca6b));
const pick = <T>(r: () => number, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
const int = (r: () => number, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
const pad = (n: number, w = 2) => String(n).padStart(w, "0");
const money = (n: number) => n.toFixed(2);

const FIRST = ["Ana", "Bruno", "Carla", "David", "Elena", "Felix", "Grace", "Hugo", "Irene", "Jonas", "Kira", "Luca", "Marta", "Nils", "Olga", "Pablo", "Quinn", "Rosa", "Sven", "Tara", "Ugo", "Vera", "Wim", "Yara", "Zoe"];
const LAST = ["Alvarez", "Berg", "Costa", "Dubois", "Eriksen", "Fischer", "Garcia", "Hansen", "Ito", "Jensen", "Kowalski", "Larsen", "Moreau", "Novak", "Okafor", "Petrov", "Rossi", "Silva", "Tanaka", "Ueda", "Vidal", "Weber", "Young", "Zimmer"];
const CITIES: [string, string][] = [["ES", "Madrid"], ["ES", "Valencia"], ["DE", "Berlin"], ["DE", "Hamburg"], ["FR", "Lyon"], ["FR", "Paris"], ["IT", "Milano"], ["NL", "Utrecht"], ["PT", "Porto"], ["SE", "Malmö"], ["US", "Austin"], ["JP", "Osaka"]];
const CATEGORIES = ["Coffee", "Tea", "Kitchen", "Books", "Garden", "Audio", "Stationery", "Outdoor"];
const ADJ = ["Classic", "Organic", "Compact", "Deluxe", "Travel", "Studio", "Nordic", "Smart", "Vintage", "Ultra"];
const NOUN: Record<string, string[]> = {
  Coffee: ["Espresso Beans", "Moka Pot", "Pour-over Kit", "Grinder"],
  Tea: ["Sencha", "Earl Grey", "Teapot", "Matcha Whisk"],
  Kitchen: ["Chef Knife", "Cutting Board", "Dutch Oven", "Spice Rack"],
  Books: ["Cookbook", "Field Guide", "Atlas", "Notebook Set"],
  Garden: ["Watering Can", "Pruner", "Seed Box", "Planter"],
  Audio: ["Headphones", "Speaker", "Turntable", "DAC"],
  Stationery: ["Fountain Pen", "Ink Bottle", "Sketchbook", "Desk Lamp"],
  Outdoor: ["Tent", "Headlamp", "Water Filter", "Backpack"],
};
const STATUSES = ["pending", "paid", "shipped", "shipped", "shipped", "delivered", "delivered", "cancelled", "refunded"];

/** `2026-03-14 09:26:53.316000 +00:00` style text of a timestamp `days` before 2026-12-01 (what the backend sends). */
function timestamp(r: () => number, maxDays: number, tz = true): string {
  const d = new Date(Date.UTC(2026, 11, 1) - Math.floor(r() * maxDays * 86400000));
  const base = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
  return tz ? `${base}.${pad(d.getUTCMilliseconds(), 3)}000 +00:00` : base;
}

// ---------------------------------------------------------------- PNG images (bytea cells)

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** A PNG file (RGB, stored deflate blocks: no compression library needed) from a pixel callback. */
export function makePng(w: number, h: number, pixel: (x: number, y: number) => [number, number, number]): Uint8Array {
  const raw = new Uint8Array(h * (1 + w * 3));
  for (let y = 0, o = 0; y < h; y++) {
    raw[o++] = 0; // filter: none
    for (let x = 0; x < w; x++) {
      const [r, g, b] = pixel(x, y);
      raw[o++] = r;
      raw[o++] = g;
      raw[o++] = b;
    }
  }
  // zlib stream of stored blocks (<= 65535 bytes each) + adler32
  const blocks: number[] = [0x78, 0x01];
  for (let i = 0; i < raw.length; i += 65535) {
    const n = Math.min(65535, raw.length - i);
    blocks.push(i + n >= raw.length ? 1 : 0, n & 0xff, n >> 8, ~n & 0xff, (~n >> 8) & 0xff);
    for (let k = 0; k < n; k++) blocks.push(raw[i + k]);
  }
  let a = 1;
  let b = 0;
  for (const v of raw) {
    a = (a + v) % 65521;
    b = (b + a) % 65521;
  }
  blocks.push(b >> 8, b & 0xff, a >> 8, a & 0xff);
  const chunk = (type: string, data: Uint8Array | number[]): number[] => {
    const body = new Uint8Array(4 + data.length);
    for (let i = 0; i < 4; i++) body[i] = type.charCodeAt(i);
    body.set(data, 4);
    const len = data.length;
    const crc = crc32(body);
    return [len >>> 24, (len >>> 16) & 0xff, (len >>> 8) & 0xff, len & 0xff, ...body, crc >>> 24, (crc >>> 16) & 0xff, (crc >>> 8) & 0xff, crc & 0xff];
  };
  const ihdr = [w >>> 24, (w >>> 16) & 0xff, (w >>> 8) & 0xff, w & 0xff, h >>> 24, (h >>> 16) & 0xff, (h >>> 8) & 0xff, h & 0xff, 8, 2, 0, 0, 0];
  return new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...chunk("IHDR", ihdr), ...chunk("IDAT", blocks), ...chunk("IEND", [])]);
}

const HUES: [number, number, number][] = [[74, 134, 255], [95, 173, 101], [242, 197, 92], [219, 92, 92], [170, 120, 220], [60, 180, 190], [235, 140, 60], [140, 150, 165]];

/** A product picture: a coloured tile with a circle (seeded colours). */
export function productImage(i: number, size = 48): Uint8Array {
  const r = rowRng(77, i);
  const bg = pick(r, HUES);
  const fg = pick(r, HUES);
  const cx = size * (0.35 + r() * 0.3);
  const cy = size * (0.35 + r() * 0.3);
  const rad = size * (0.18 + r() * 0.12);
  return makePng(size, size, (x, y) => {
    const d = Math.hypot(x - cx, y - cy);
    if (d < rad) return fg;
    const shade = 0.75 + 0.25 * (1 - y / size);
    return [Math.round(bg[0] * shade), Math.round(bg[1] * shade), Math.round(bg[2] * shade)];
  });
}

/** A user avatar: initials-like two-tone pattern. */
export function avatarImage(i: number, size = 32): Uint8Array {
  const r = rowRng(91, i);
  const a = pick(r, HUES);
  const b = pick(r, HUES);
  const bits = Math.floor(r() * 0x7fff);
  return makePng(size, size, (x, y) => {
    const cx = Math.floor((x / size) * 5);
    const cy = Math.floor((y / size) * 5);
    const mx = cx > 2 ? 4 - cx : cx;
    return (bits >> (cy * 3 + mx)) & 1 ? a : b;
  });
}

/** Grid cell of a binary value the way the backend sends it: the first `preview` bytes, `len` and `truncated`. */
export function binaryCell(bytes: Uint8Array, preview = 32): Cell {
  return { $bin: bytesToHex(bytes.subarray(0, preview)), len: bytes.length, truncated: bytes.length > preview };
}

// ---------------------------------------------------------------- tables

export interface SampleTable {
  name: string;
  columns: GridColumn[];
  row: (i: number) => Cell[];
  /** Full value of a binary cell for the value viewer (`cellSource`). */
  full?: (i: number, column: string) => Uint8Array | null;
}

export const CUSTOMER_COLUMNS: GridColumn[] = [
  { name: "id", typeName: "int4", isPk: true, nullable: false },
  { name: "email", typeName: "varchar(255)", nullable: false, isIndexed: true },
  { name: "full_name", typeName: "text", nullable: false },
  { name: "country", typeName: "char(2)", nullable: false },
  { name: "city", typeName: "varchar(80)" },
  { name: "created_at", typeName: "timestamptz", nullable: false },
  { name: "is_active", typeName: "bool", nullable: false },
  { name: "loyalty_points", typeName: "int4" },
  { name: "balance", typeName: "numeric(12,2)" },
  { name: "preferences", typeName: "jsonb" },
  { name: "avatar", typeName: "bytea" },
];

function customerRow(i: number): Cell[] {
  const r = rowRng(1, i);
  const first = pick(r, FIRST);
  const last = pick(r, LAST);
  const [country, city] = pick(r, CITIES);
  const prefs = r() < 0.25 ? null : { newsletter: r() < 0.6, language: pick(r, ["en", "es", "de", "fr", "it"]), theme: pick(r, ["dark", "light", "auto"]), tags: r() < 0.5 ? ["vip"] : [] };
  return [
    i + 1,
    `${first}.${last}${i > 600 ? i : ""}@example.com`.toLowerCase(),
    `${first} ${last}`,
    country,
    r() < 0.08 ? null : city,
    timestamp(r, 1400),
    r() < 0.88,
    r() < 0.15 ? null : int(r, 0, 25000),
    money(r() * 900 - 120),
    prefs,
    r() < 0.4 ? null : binaryCell(avatarImage(i)),
  ];
}

export const PRODUCT_COLUMNS: GridColumn[] = [
  { name: "id", typeName: "int4", isPk: true, nullable: false },
  { name: "sku", typeName: "varchar(32)", nullable: false, isIndexed: true },
  { name: "name", typeName: "text", nullable: false },
  { name: "category", typeName: "varchar(40)" },
  { name: "price", typeName: "numeric(10,2)", nullable: false },
  { name: "stock", typeName: "int4", nullable: false },
  { name: "weight_kg", typeName: "numeric(6,3)" },
  { name: "discontinued", typeName: "bool", nullable: false },
  { name: "attributes", typeName: "jsonb" },
  { name: "image", typeName: "bytea" },
  { name: "created_at", typeName: "timestamp", nullable: false },
];

function productRow(i: number): Cell[] {
  const r = rowRng(2, i);
  const cat = pick(r, CATEGORIES);
  const name = `${pick(r, ADJ)} ${pick(r, NOUN[cat])}`;
  return [
    i + 1,
    `${cat.slice(0, 3).toUpperCase()}-${pad(int(r, 0, 9999), 4)}-${String.fromCharCode(65 + (i % 26))}`,
    name,
    r() < 0.05 ? null : cat,
    money(3 + r() * 480),
    int(r, 0, 900),
    r() < 0.1 ? null : (0.05 + r() * 12).toFixed(3),
    r() < 0.07,
    r() < 0.2 ? null : { color: pick(r, ["black", "white", "oak", "steel", "sage"]), dimensions: { w: int(r, 5, 80), h: int(r, 5, 80), d: int(r, 2, 40) }, warrantyYears: int(r, 0, 5), materials: [pick(r, ["steel", "ceramic", "wood", "cotton", "glass"]), pick(r, ["rubber", "paper", "aluminium"])] },
    r() < 0.15 ? null : binaryCell(productImage(i)),
    timestamp(r, 900, false),
  ];
}

export const ORDER_COLUMNS: GridColumn[] = [
  { name: "id", typeName: "int8", isPk: true, nullable: false },
  { name: "customer_id", typeName: "int4", isFk: true, nullable: false, isIndexed: true },
  { name: "status", typeName: "varchar(16)", nullable: false },
  { name: "placed_at", typeName: "timestamptz", nullable: false },
  { name: "shipped_on", typeName: "date" },
  { name: "total", typeName: "numeric(12,2)", nullable: false },
  { name: "currency", typeName: "char(3)", nullable: false },
  { name: "paid", typeName: "bool", nullable: false },
  { name: "notes", typeName: "text" },
  { name: "metadata", typeName: "json" },
];

function orderRow(i: number): Cell[] {
  const r = rowRng(3, i);
  const status = pick(r, STATUSES);
  const placed = timestamp(r, 720);
  const shipped = status === "shipped" || status === "delivered" ? placed.slice(0, 8) + pad(Math.min(28, Number(placed.slice(8, 10)) + int(r, 0, 3))) : null;
  return [
    100000 + i,
    int(r, 1, 5000),
    status,
    placed,
    shipped,
    money(5 + r() * 640),
    pick(r, ["EUR", "EUR", "EUR", "USD", "SEK", "JPY"]),
    status !== "pending" && status !== "cancelled",
    r() < 0.82 ? null : pick(r, ["Leave at the door", "Gift wrap, no invoice in the box", "Call before delivery", "Fragile!\nHandle with care", "Customer asked for a bigger box"]),
    r() < 0.3 ? null : { channel: pick(r, ["web", "ios", "android", "pos"]), coupon: r() < 0.3 ? pick(r, ["WELCOME10", "SPRING", "VIP25"]) : null, items: int(r, 1, 7) },
  ];
}

export const ORDER_ITEM_COLUMNS: GridColumn[] = [
  { name: "id", typeName: "int8", isPk: true, nullable: false },
  { name: "order_id", typeName: "int8", isFk: true, nullable: false, isIndexed: true },
  { name: "product_id", typeName: "int4", isFk: true, nullable: false },
  { name: "quantity", typeName: "int2", nullable: false },
  { name: "unit_price", typeName: "numeric(10,2)", nullable: false },
  { name: "discount", typeName: "numeric(4,2)" },
  { name: "line_total", typeName: "numeric(12,2)", readOnly: true },
];

function orderItemRow(i: number): Cell[] {
  const r = rowRng(4, i);
  const qty = int(r, 1, 6);
  const price = 3 + r() * 300;
  const discount = r() < 0.7 ? null : pick(r, [0.05, 0.1, 0.15, 0.25]);
  return [i + 1, 100000 + Math.floor(i / 3), int(r, 1, 400), qty, money(price), discount === null ? null : discount.toFixed(2), money(qty * price * (1 - (discount ?? 0)))];
}

export const TABLES: Record<"customers" | "products" | "orders" | "order_items", SampleTable> = {
  customers: { name: "customers", columns: CUSTOMER_COLUMNS, row: customerRow, full: (i, c) => (c === "avatar" ? avatarImage(i) : null) },
  products: { name: "products", columns: PRODUCT_COLUMNS, row: productRow, full: (i, c) => (c === "image" ? productImage(i) : null) },
  orders: { name: "orders", columns: ORDER_COLUMNS, row: orderRow },
  order_items: { name: "order_items", columns: ORDER_ITEM_COLUMNS, row: orderItemRow },
};
export type TableName = keyof typeof TABLES;

/**
 * An in-memory result: lazily computed rows (cached once drawn), a reactive-free accessor for `DataGrid.getRow`, and
 * `apply` for submitted changes (the host side of `onSubmit`: rows are updated / inserted / deleted, then `version` bumps).
 */
export function createRowStore(table: SampleTable, count: number) {
  const cache: (Cell[] | undefined)[] = [];
  let rows = count;
  const getRow = (i: number): Cell[] | undefined => (i < 0 || i >= rows ? undefined : (cache[i] ??= table.row(i)));
  return {
    columns: table.columns,
    getRow,
    rowCount: () => rows,
    /** Appends `n` more rows (paging / "load more"). */
    grow(n: number) {
      rows += n;
    },
    apply(changes: GridChange[]) {
      const deleted = new Set<number>();
      const idx = (name: string) => table.columns.findIndex((c) => c.name === name);
      for (const ch of changes) {
        if (ch.kind === "update" && ch.row >= 0) {
          const row = [...(getRow(ch.row) ?? [])];
          for (const [k, v] of Object.entries(ch.values)) row[idx(k)] = v;
          cache[ch.row] = row;
        } else if (ch.kind === "delete" && ch.row >= 0) deleted.add(ch.row);
        else if (ch.kind === "insert") {
          const row: Cell[] = table.columns.map(() => null);
          for (const [k, v] of Object.entries(ch.values)) row[idx(k)] = v;
          for (let i = 0; i < rows; i++) getRow(i);
          cache.length = rows;
          cache.push(row);
          rows++;
        }
      }
      if (deleted.size) {
        for (let i = 0; i < rows; i++) getRow(i);
        const kept = cache.slice(0, rows).filter((_, i) => !deleted.has(i));
        cache.length = 0;
        cache.push(...kept);
        rows = kept.length;
      }
    },
    /** `DataGrid.cellSource` for the binary columns (the value viewer loads the whole image). */
    cellSource: ((): CellSource | undefined => {
      if (!table.full) return undefined;
      const full = table.full;
      return {
        async fetch(key, column) {
          await new Promise((r) => setTimeout(r, 120));
          const bytes = full(Number(key.id) - 1, column) ?? new Uint8Array();
          return { kind: "binary", base64: bytesToBase64(bytes), len: bytes.length, truncated: false };
        },
      };
    })(),
  };
}

/** Foreign keys of the sample schema for `DataGrid.navigation` (the host opens the target; stories only notify). */
export function shopNavigation(table: TableName, open: (label: string, row: Record<string, Cell>) => void): GridNavigation {
  const out: Record<string, { label: string; qualified: string; columns: string[] }[]> =
    table === "orders"
      ? { customer_id: [{ label: "customers (id)", qualified: "public.customers", columns: ["customer_id"] }] }
      : table === "order_items"
        ? { order_id: [{ label: "orders (id)", qualified: "public.orders", columns: ["order_id"] }], product_id: [{ label: "products (id)", qualified: "public.products", columns: ["product_id"] }] }
        : {};
  const incoming: Record<string, { label: string; qualified: string }[]> =
    table === "customers"
      ? { id: [{ label: "orders (customer_id)", qualified: "public.orders" }] }
      : table === "orders"
        ? { id: [{ label: "order_items (order_id)", qualified: "public.order_items" }] }
        : table === "products"
          ? { id: [{ label: "order_items (product_id)", qualified: "public.order_items" }] }
          : {};
  return {
    referenced: (c) => (out[c] ?? []).map((t) => ({ ...t, open: (row) => open(t.label, row), enabled: (row) => t.columns.every((k) => row[k] !== null && row[k] !== undefined) })),
    related: (c) => (incoming[c] ?? []).map((t) => ({ ...t, open: (row) => open(t.label, row) })),
  };
}

export const fkColumnsOf = (table: TableName): ReadonlySet<string> =>
  new Set(table === "orders" ? ["customer_id"] : table === "order_items" ? ["order_id", "product_id"] : []);

// ---------------------------------------------------------------- editor: schema snapshot and scripts

const col = (c: GridColumn, fk: Set<string>) => ({ name: c.name, type: c.typeName, key: c.isPk ? ("pk" as const) : fk.has(c.name) ? ("fk" as const) : undefined });

/** The shop schema as the editor's `SchemaSnapshot` (completion, inspections, navigation). */
export const SHOP_SCHEMA: SchemaSnapshot = {
  database: "shop",
  schemas: [
    {
      name: "public",
      tables: [
        { name: "customers", kind: "table", columns: CUSTOMER_COLUMNS.map((c) => col(c, new Set())) },
        { name: "products", kind: "table", columns: PRODUCT_COLUMNS.map((c) => col(c, new Set())) },
        {
          name: "orders",
          kind: "table",
          columns: ORDER_COLUMNS.map((c) => col(c, new Set(["customer_id"]))),
          foreignKeys: [{ name: "orders_customer_id_fkey", columns: ["customer_id"], refSchema: "public", refTable: "customers", refColumns: ["id"] }],
        },
        {
          name: "order_items",
          kind: "table",
          columns: ORDER_ITEM_COLUMNS.map((c) => col(c, new Set(["order_id", "product_id"]))),
          foreignKeys: [
            { name: "order_items_order_id_fkey", columns: ["order_id"], refSchema: "public", refTable: "orders", refColumns: ["id"] },
            { name: "order_items_product_id_fkey", columns: ["product_id"], refSchema: "public", refTable: "products", refColumns: ["id"] },
          ],
        },
        {
          name: "revenue_by_country",
          kind: "view",
          columns: [
            { name: "country", type: "char(2)" },
            { name: "orders", type: "int8" },
            { name: "revenue", type: "numeric" },
          ],
        },
      ],
      routines: [
        { name: "order_total", args: "p_order_id bigint", returns: "numeric" },
        { name: "customer_ltv", args: "p_customer_id integer", returns: "numeric" },
        { name: "restock", args: "p_product_id integer, p_qty integer", returns: "void" },
      ],
    },
    {
      name: "audit",
      tables: [
        {
          name: "events",
          kind: "table",
          columns: [
            { name: "id", type: "int8", key: "pk" },
            { name: "happened_at", type: "timestamptz" },
            { name: "actor", type: "text" },
            { name: "payload", type: "jsonb" },
          ],
        },
      ],
    },
  ],
};

export const SAMPLE_SQL: Record<Dialect, string> = {
  postgres: `-- revenue per country, last 30 days
select c.country,
       count(distinct o.id) as orders,
       sum(o.total)         as revenue
from orders o
         join customers c on c.id = o.customer_id
where o.placed_at >= now() - interval '30 days'
  and o.status <> 'cancelled'
group by c.country
order by revenue desc
limit 50;

-- top products with their JSON attributes
select p.sku, p.name, p.price, p.attributes ->> 'color' as color
from products p
where not p.discontinued
  and p.stock > 0
order by p.price desc;

update products
set stock = stock + 10
where id = 42;
`,
  mysql: `-- MySQL: last orders with the customer e-mail
SELECT o.id, c.email, o.total, o.placed_at
FROM \`orders\` o
         JOIN customers c ON c.id = o.customer_id
WHERE o.placed_at >= NOW() - INTERVAL 7 DAY
ORDER BY o.placed_at DESC
LIMIT 100;

INSERT INTO products (sku, name, price, stock)
VALUES ('TEA-0042-A', 'Organic Sencha', 12.50, 120)
ON DUPLICATE KEY UPDATE stock = stock + VALUES(stock);
`,
  sqlite: `-- SQLite: daily order count
SELECT date(placed_at) AS day, count(*) AS orders, round(sum(total), 2) AS revenue
FROM orders
WHERE placed_at >= date('now', '-14 days')
GROUP BY day
ORDER BY day;

PRAGMA table_info(order_items);
`,
  oracle: `-- Oracle: customers without orders
SELECT c.id, c.full_name, c.created_at
FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)
ORDER BY c.created_at DESC
FETCH FIRST 20 ROWS ONLY;

BEGIN
  UPDATE products SET stock = stock - 1 WHERE id = 7;
  COMMIT;
END;
/
`,
};

/** DDL of `orders` (the read-only DDL view). */
export const ORDERS_DDL = `create table public.orders
(
    id          bigint generated always as identity primary key,
    customer_id integer        not null references public.customers,
    status      varchar(16)    not null default 'pending',
    placed_at   timestamptz    not null default now(),
    shipped_on  date,
    total       numeric(12, 2) not null,
    currency    char(3)        not null default 'EUR',
    paid        boolean        not null default false,
    notes       text,
    metadata    json
);

create index orders_customer_id_idx on public.orders (customer_id);
`;

/** A long, realistic script (~300 lines): DDL, DML, reports, a function and comments. */
export function longScript(): string {
  const out: string[] = ["-- shop maintenance script", "-- generated sample: DDL, data fixes and reports", ""];
  out.push(
    "create table if not exists audit.events (",
    "    id          bigserial primary key,",
    "    happened_at timestamptz not null default now(),",
    "    actor       text        not null,",
    "    payload     jsonb",
    ");",
    "",
    "create or replace function order_total(p_order_id bigint) returns numeric",
    "    language sql stable as",
    "$$",
    "select coalesce(sum(i.line_total), 0)",
    "from order_items i",
    "where i.order_id = p_order_id",
    "$$;",
    "",
  );
  const r = mulberry32(2026);
  let n = 0;
  while (out.length < 296) {
    n++;
    switch (n % 5) {
      case 0:
        out.push(`-- report ${n}: orders of customer ${int(r, 1, 5000)}`, "select o.id, o.status, o.total, order_total(o.id) as recomputed", "from orders o", `where o.customer_id = ${int(r, 1, 5000)}`, "order by o.placed_at desc;", "");
        break;
      case 1:
        out.push(`update products`, `set price = round(price * ${(1 + r() * 0.1).toFixed(2)}, 2)`, `where category = '${pick(r, CATEGORIES)}'`, "  and not discontinued;", "");
        break;
      case 2:
        out.push(
          "insert into order_items (order_id, product_id, quantity, unit_price)",
          `values (${100000 + int(r, 0, 99999)}, ${int(r, 1, 400)}, ${int(r, 1, 5)}, ${money(3 + r() * 200)});`,
          "",
        );
        break;
      case 3:
        out.push(
          "select c.country, date_trunc('month', o.placed_at) as month, sum(o.total) as revenue",
          "from orders o",
          "         join customers c on c.id = o.customer_id",
          `where o.status in ('paid', 'shipped', 'delivered')`,
          "group by 1, 2",
          "order by 2 desc, 3 desc;",
          "",
        );
        break;
      default:
        out.push("delete", "from audit.events", `where happened_at < now() - interval '${int(r, 30, 365)} days';`, "");
    }
  }
  out.push("-- end of script", "");
  return out.join("\n");
}
