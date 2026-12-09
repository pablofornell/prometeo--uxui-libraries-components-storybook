import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { For, Show, createMemo, createSignal } from "solid-js";
import { withHosts } from "../storybook/withHosts";
import { copyText } from "./clipboard";
import { Icon } from "./Icon";
import { iconNames } from "./icons";
import { TextField } from "./TextField";

const meta = {
  title: "Datum/Primitives/Icon",
  component: Icon,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "An icon from the library's 346 SVGs, addressed by its path under `src/assets/icons` without the extension (`dg/table`, `refresh`, `settings@20x20`). " +
          "It follows the theme: in dark mode it loads the `_dark` file. Use the `@20x20` artwork at size 20 (main toolbar, stripes) and the plain one at 16. " +
          "Decorative (`alt=\"\"`): give the button that holds it a title. `src` takes any image URL instead (not theme-aware). The `dg/*` icons are proprietary DataGrip artwork: see the Overview.",
      },
    },
  },
  args: { name: "dg/table", size: 16 },
  argTypes: { name: { control: "text" }, size: { control: { type: "number", min: 8, max: 96 } }, src: { control: "text" }, class: { control: false }, style: { control: false } },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  parameters: { docs: { description: { story: "16 px (trees, menus, tool windows), 20 px with the `@20x20` artwork (main toolbar), and the same SVG scaled to 32 and 64 px." } } },
  render: () => (
    <div style={{ display: "flex", gap: "24px", "align-items": "flex-end", color: "var(--dg-text-muted)", "font-size": "11px" }}>
      {(
        [
          ["dg/database", 16],
          ["menu@20x20", 20],
          ["dg/database", 32],
          ["dg/database", 64],
        ] as const
      ).map(([name, size]) => (
        <div style={{ display: "flex", "flex-direction": "column", "align-items": "center", gap: "8px" }}>
          <Icon name={name} size={size} />
          <span>{size} px</span>
        </div>
      ))}
    </div>
  ),
};

export const Gallery: Story = {
  parameters: { layout: "fullscreen", docs: { description: { story: "Every icon of the library. Type to filter, click one to copy its name." } } },
  render: () => {
    const all = iconNames();
    const [q, setQ] = createSignal("");
    const [size, setSize] = createSignal(24);
    const [copied, setCopied] = createSignal("");
    const shown = createMemo(() => all.filter((n) => n.toLowerCase().includes(q().trim().toLowerCase())));
    return (
      <div style={{ padding: "16px", "box-sizing": "border-box", width: "100%" }}>
        <div style={{ display: "flex", gap: "12px", "align-items": "center", "margin-bottom": "12px" }}>
          <div style={{ width: "280px" }}>
            <TextField placeholder="Filter icons…" value={q()} onInput={setQ} prefix={<Icon name="search" />} />
          </div>
          <label style={{ color: "var(--dg-text-muted)", display: "flex", gap: "6px", "align-items": "center" }}>
            Size
            <input type="range" min="16" max="48" step="4" value={size()} onInput={(e) => setSize(+e.currentTarget.value)} />
            {size()}px
          </label>
          <span style={{ color: "var(--dg-text-muted)" }}>
            {shown().length} of {all.length}
            <Show when={copied()}> · copied <b style={{ color: "var(--dg-text)" }}>{copied()}</b></Show>
          </span>
        </div>
        <div style={{ display: "grid", "grid-template-columns": "repeat(auto-fill, minmax(150px, 1fr))", gap: "6px" }}>
          <For each={shown()}>
            {(n) => (
              <button
                type="button"
                title={n}
                onClick={() => void copyText(n).then(() => setCopied(n))}
                style={{
                  display: "flex",
                  "flex-direction": "column",
                  "align-items": "center",
                  gap: "6px",
                  padding: "10px 6px",
                  border: "1px solid var(--dg-border, transparent)",
                  "border-radius": "6px",
                  background: "var(--dg-island-bg)",
                  color: "var(--dg-text)",
                  cursor: "pointer",
                  "min-width": 0,
                }}
              >
                <Icon name={n} size={size()} />
                <span style={{ "font-size": "11px", color: "var(--dg-text-muted)", "max-width": "100%", overflow: "hidden", "text-overflow": "ellipsis", "white-space": "nowrap" }}>{n}</span>
              </button>
            )}
          </For>
        </div>
      </div>
    );
  },
};
