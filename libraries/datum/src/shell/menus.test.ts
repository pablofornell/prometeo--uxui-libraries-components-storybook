import { describe, expect, it } from "vitest";
import type { MenuItem } from "../ui/Menu";
import { GEAR_MENU, MAIN_MENU } from "./stories-data";

/** Letters (lower-cased) that share a mnemonic among the items of one menu level. */
function clashes(items: MenuItem[], where: string): string[] {
  const out: string[] = [];
  const seen = new Map<string, string>();
  for (const it of items) {
    if (it.type) continue;
    const label = it.label ?? it.action ?? "?";
    const m = it.mnemonic?.toLowerCase();
    if (m) {
      const prev = seen.get(m);
      if (prev) out.push(`${where}: "${m}" used by ${prev} and ${label}`);
      else seen.set(m, label);
    }
    if (it.children) out.push(...clashes(it.children, `${where} > ${label}`));
  }
  return out;
}

describe("main menu mnemonics", () => {
  it("are unique among the bar entries", () => {
    const letters = MAIN_MENU.map((m) => m.mnemonic.toLowerCase());
    expect(new Set(letters).size).toBe(letters.length);
  });

  it("are unique inside every menu and submenu", () => {
    const all = MAIN_MENU.flatMap((m) => clashes(m.items, m.label));
    expect(all).toEqual([]);
  });
});

describe("gear menu", () => {
  it("offers About after the layout reset", () => {
    const actions = GEAR_MENU.map((it) => ("action" in it ? it.action : undefined)).filter(Boolean);
    expect(actions).toEqual(["app.settings", "app.themePopup", "app.keymapPopup", "window.resetLayout", "help.about"]);
  });
});

describe("View menu", () => {
  it("has the UI scale entries", () => {
    const view = MAIN_MENU.find((m) => m.label === "View")!;
    const actions = view.items.map((it) => ("action" in it ? it.action : undefined));
    expect(actions).toEqual(expect.arrayContaining(["view.zoomIn", "view.zoomOut", "view.zoomReset"]));
  });
});
