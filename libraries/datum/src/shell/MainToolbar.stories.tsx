import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { createSignal } from "solid-js";
import { fn } from "storybook/test";
import { docOnly } from "../storybook/argTypes";
import { withHosts } from "../storybook/withHosts";
import { GEAR_MENU, MAIN_MENU, TOOL_WINDOW_BUTTONS } from "./stories-data";
import { MainToolbar, type MainToolbarProps } from "./MainToolbar";
import type { MenuItem } from "../ui/Menu";

const moreWindows: MenuItem[] = [
  { action: "toolwindow.explorer", trailing: { icon: "pin", selectedIcon: "pin-selected", selected: true, title: "Unpin from the Toolbar", run: () => {} } },
  { action: "toolwindow.output", trailing: { icon: "pin", selectedIcon: "pin-selected", selected: true, title: "Unpin from the Toolbar", run: () => {} } },
  { action: "toolwindow.services", trailing: { icon: "pin", selectedIcon: "pin-selected", selected: false, title: "Pin to the Toolbar", run: () => {} } },
];

const meta = {
  title: "Datum/Shell/MainToolbar",
  component: MainToolbar,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The 40 px main toolbar of the window: the hamburger that expands into the menu bar (Alt+\\ or Alt+letter from anywhere), the tool window buttons with a \"more\" list, " +
          "Search Everywhere, extra `rightActions`, the gear menu and, for a frameless desktop window, minimize / maximize / close. It is presentational: menus, tool window state and " +
          "window controls are props, and every click is a callback.",
      },
    },
  },
  args: {
    menu: MAIN_MENU,
    gearMenu: GEAR_MENU,
    moreToolWindows: moreWindows,
    toolWindows: TOOL_WINDOW_BUTTONS.slice(0, 3),
    searchAction: "nav.searchEverywhere",
    windowControls: false,
    maximized: false,
    onToggleToolWindow: fn(),
    onSearch: fn(),
    onMenuBarOpenChange: fn(),
    onMinimize: fn(),
    onToggleMaximize: fn(),
    onClose: fn(),
  },
  argTypes: { ...docOnly(["menu", "gearMenu", "toolWindows", "moreToolWindows", "rightActions"]), searchAction: { control: "text" } },
  render: (args: MainToolbarProps) => {
    const [shown, setShown] = createSignal(new Set(["explorer", "output"]));
    return (
      <MainToolbar
        {...args}
        toolWindows={(args.toolWindows ?? []).map((t) => ({ ...t, visible: shown().has(t.id) }))}
        onToggleToolWindow={(id) => {
          args.onToggleToolWindow?.(id);
          setShown((s) => {
            const n = new Set(s);
            if (!n.delete(id)) n.add(id);
            return n;
          });
        }}
      />
    );
  },
} satisfies Meta<MainToolbarProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "Hamburger (opens the menu bar), tool window buttons, search and gear." } } },
};

export const MenuBarOpen: Story = {
  args: { menuBarOpen: true },
  parameters: { docs: { description: { story: "The menu bar expanded. Click an entry to drop it down; hovering the others or Left/Right switches menus." } } },
};

export const WithWindowControls: Story = {
  args: { windowControls: true },
  parameters: { docs: { description: { story: "Window controls of a frameless desktop window; the host supplies the callbacks (the app called the Tauri window API)." } } },
};

export const FiveToolWindows: Story = {
  args: { toolWindows: TOOL_WINDOW_BUTTONS },
  parameters: { docs: { description: { story: "Every sample tool window pinned to the toolbar." } } },
};

export const ExtraRightActions: Story = {
  parameters: { docs: { description: { story: "Any button next to Search through `rightActions` (the app put its MCP toggle there)." } } },
  args: { rightActions: <button type="button" class="dg-action-button dg-toolbar-btn" style={{ width: "30px", height: "30px" }} title="Extra">★</button> },
};
