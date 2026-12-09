import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Show, createSignal } from "solid-js";
import { fn } from "storybook/test";
import { binaryCell, productImage } from "../storybook/shopData";
import { keepDocsScroll } from "../storybook/keepDocsScroll";
import { withHosts } from "../storybook/withHosts";
import { notify } from "../ui/Notification";
import { showOsd } from "../ui/Osd";
import { bytesToBase64, bytesToHex } from "./value/bytes";
import type { LoadValueFile, SaveValueFile } from "./value/files";
import { ValueEditor, type ValueEditorProps } from "./ValueEditor";

const image = productImage(3, 96);
const attributes = {
  color: "oak",
  dimensions: { w: 42, h: 18, d: 30 },
  warrantyYears: 2,
  materials: ["wood", "steel"],
  variants: [
    { sku: "KIT-0042-A", stock: 12, price: "49.90" },
    { sku: "KIT-0042-B", stock: 0, price: "54.90", discontinued: true },
  ],
  notes: null,
};
const blob = new Uint8Array(Array.from({ length: 700 }, (_, i) => (i * 37 + (i >> 3)) & 0xff));

/** Browser stand-ins for the host's save / open dialogs. */
const saveFile: SaveValueFile = async (name, ext, bytes) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([bytes as BlobPart]));
  a.download = `${name}.${ext}`;
  notify({ kind: "info", title: "Save to file", body: `${a.download} (${bytes.length} bytes): a browser host would click a download link.`, timeout: 4000 });
  URL.revokeObjectURL(a.href);
  return true;
};
const loadFile: LoadValueFile = () =>
  new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.onchange = () => {
      const f = input.files?.[0];
      resolve(f ? { name: f.name, size: f.size, read: async () => new Uint8Array(await f.arrayBuffer()) } : null);
    };
    input.click();
  });

const meta = {
  title: "Datum/Grid/ValueEditor",
  component: ValueEditor,
  tags: ["autodocs"],
  decorators: [withHosts, keepDocsScroll],
  parameters: {
    layout: "padded",
    docs: {
      story: { inline: false, iframeHeight: 520 },
      description: {
        component:
          "The value viewer and editor of a cell (Shift+Enter in a grid), with tabs for text, a JSON tree, an image and a hex dump, picked from the column type and the bytes. " +
          "Text and JSON are edited (Ctrl+Enter applies, Esc cancels); binary values are viewed, loaded in full (`loadFull`), saved to a file and, in an editable table, replaced by a file. " +
          "File access belongs to the host: `onSaveFile` / `onLoadFile` (the app used its Tauri dialogs; these stories use the browser's); `onLoadFile` resolves `{ name, size, read }` so the 32 MB cap is checked before the file is read; without them the buttons are hidden.",
      },
    },
  },
  args: {
    title: "notes",
    typeName: "text",
    text: "Leave at the door.\nCall before delivery: +34 600 000 000",
    readOnly: false,
    onApply: fn(),
    onApplyValue: fn(),
    onCancel: fn(),
    onSaveFile: saveFile,
    onLoadFile: loadFile,
    canLoad: true,
  },
  argTypes: {
    cell: { control: false },
    onSaveFile: { control: false },
    onLoadFile: { control: false },
    loadFull: { control: false },
    text: { control: "text" },
    kind: { control: false },
  },
  render: (args) => {
    const [open, setOpen] = createSignal(true);
    return (
      <div class="dgg" style={{ position: "relative", height: "480px", width: "min(900px, 100%)" }}>
        <button class="dgg-btn" style={{ margin: "8px", "align-self": "flex-start" }} onClick={() => setOpen(true)}>
          Open value editor
        </button>
        <Show when={open()}>
          <div class="dgg-ve-wrap">
            <ValueEditor
              {...(args as ValueEditorProps)}
              onApply={(t) => (showOsd(`Apply: ${t.length} chars`), args.onApply(t), setOpen(false))}
              onApplyValue={(v) => (showOsd(`Set value: ${JSON.stringify(v).slice(0, 40)}…`), args.onApplyValue?.(v), setOpen(false))}
              onCancel={() => (args.onCancel(), setOpen(false))}
            />
          </div>
        </Show>
      </div>
    );
  },
} satisfies Meta<typeof ValueEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "A text cell: edit, Ctrl+Enter applies, Esc cancels." } } },
};

export const JsonTree: Story = {
  name: "JSON Tree",
  parameters: { docs: { description: { story: "A jsonb cell: pretty-printed text and the JSON tree tab." } } }, args: { title: "attributes", typeName: "jsonb", json: true, text: JSON.stringify(attributes), cell: attributes as never } };

export const Image: Story = {
  parameters: { docs: { description: { story: "A bytea PNG (a product image): the Image tab first, Hex next to it." } } }, args: { title: "image", typeName: "bytea", kind: "binary", text: "0x" + bytesToHex(image), cell: { $bin: bytesToHex(image), len: image.length } as never } };

export const Hex: Story = {
  parameters: { docs: { description: { story: "A 700-byte binary value that is not an image: the Hex tab." } } }, args: { title: "payload", typeName: "bytea", kind: "binary", text: "", cell: { $bin: bytesToHex(blob), len: blob.length } as never, canLoad: false } };

export const TruncatedBinary: Story = {
  parameters: { docs: { description: { story: "A truncated preview: Load full value fetches the rest (here after 300 ms)." } } },
  args: {
    title: "image",
    typeName: "bytea",
    kind: "binary",
    text: "",
    cell: binaryCell(image, 32) as never,
    loadFull: async () => (await new Promise((r) => setTimeout(r, 300)), { kind: "binary", base64: bytesToBase64(image), len: image.length, truncated: false }),
  },
};

export const ReadOnly: Story = {
  parameters: { docs: { description: { story: "A read-only result: no Apply, no Load from file." } } }, args: { readOnly: true, canLoad: false, title: "full_name", typeName: "text", text: "Marta Rossi" } };

export const WithoutFileAccess: Story = {
  parameters: { docs: { description: { story: "No file callbacks from the host: neither Save to file nor Load from file." } } }, args: { onSaveFile: undefined, onLoadFile: undefined, title: "notes", text: "No file buttons here: the host passed no onSaveFile / onLoadFile." } };
