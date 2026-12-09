import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { createSignal } from "solid-js";
import { createEditorModel } from "../storybook/editorModel";
import { SqlEditor } from "../editor/SqlEditor";
import { ResultGrid } from "../storybook/ResultGrid";
import { SampleOutputLog } from "../storybook/SampleViews";
import { ORDERS_DDL, SAMPLE_SQL, SHOP_SCHEMA } from "../storybook/shopData";
import { Window } from "../storybook/Window";
import { withHosts } from "../storybook/withHosts";
import { ActionButton } from "../ui/ActionButton";
import { type MenuItem, openMenu } from "../ui/Menu";
import { notify } from "../ui/Notification";
import { Tabs } from "../ui/Tabs";
import { Tree, type TreeController } from "../ui/Tree";
import { AboutDialog } from "./AboutDialog";
import { EditorArea } from "./EditorArea";
import { MainToolbar } from "./MainToolbar";
import { ExplorerToolbarPlaceholder } from "./Placeholders";
import { AppFrame, Shell } from "./Shell";
import { StatusBar } from "./StatusBar";
import { GEAR_MENU, MAIN_MENU, TOOL_WINDOW_BUTTONS, explorerLoader, explorerRoots } from "./stories-data";
import { ToolWindowPanel } from "./ToolWindowPanel";
import type { EditorTab, ToolWindowAnchor } from "./types";

interface Args {
  explorerWidth: number;
  outputHeight: number;
  showFiles: boolean;
  statusPosition: string;
}

const meta = {
  title: "Datum/Shell/Workbench",
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "fullscreen",
    docs: {
      story: { inline: false, iframeHeight: 640 },
      description: {
        component:
          "The whole IDE, composed from the library: the presentational shell wired to sample state (main toolbar with menu bar, a lazy explorer tree, editor tabs with split panes, " +
          "the output window with result tabs, the status bar) with the real `SqlEditor` in the console and DDL tabs and the real `DataGrid` in the table tabs and result panel. " +
          "Use it as the reference for wiring a host: everything the app took from its stores comes from `shell/stories-data.ts` and `storybook/editorModel.ts`.",
      },
    },
  },
  args: { explorerWidth: 330, outputHeight: 270, showFiles: false, statusPosition: "6:19" },
  argTypes: {
    explorerWidth: { control: { type: "range", min: 160, max: 600, step: 10 }, description: "Initial width of the Database Explorer (px)." },
    outputHeight: { control: { type: "range", min: 100, max: 500, step: 10 }, description: "Initial height of the Database Output window (px)." },
    showFiles: { control: "boolean", description: "Open the right-hand Files dock." },
    statusPosition: { control: "text", description: "Initial caret shown in the status bar (`line:col`)." },
  },
  render: (args: Args) => {
    const model = createEditorModel();
    const [visible, setVisible] = createSignal<Record<string, boolean>>({ explorer: true, output: true, files: args.showFiles });
    const [sizes, setSizes] = createSignal({ left: args.explorerWidth, right: 300, bottom: args.outputHeight });
    const [maximized, setMaximized] = createSignal<ToolWindowAnchor | null>(null);
    const [active, setActive] = createSignal("explorer");
    const [resultTab, setResultTab] = createSignal("r1");
    const [about, setAbout] = createSignal(false);
    const [barOpen, setBarOpen] = createSignal(false);
    let tree!: TreeController;

    const toggle = (id: string) => setVisible((v) => ({ ...v, [id]: !v[id] }));
    const hide = (id: string) => setVisible((v) => ({ ...v, [id]: false }));
    const size = (a: ToolWindowAnchor, id: string) => (visible()[id] ? sizes()[a] : 0);
    const resize = (a: ToolWindowAnchor, px: number) => setSizes((s) => ({ ...s, [a]: px }));
    const toggleMax = (a: ToolWindowAnchor) => setMaximized((m) => (m === a ? null : a));

    const moreWindows = (): MenuItem[] => ["explorer", "output", "files"].map((id) => ({ action: "toolwindow." + id }));
    const sampleMenu = MAIN_MENU.map((m) => (m.label === "Help" ? { ...m, items: m.items.map((i) => ("mnemonic" in i && i.mnemonic === "A" ? { ...i, run: () => setAbout(true) } : i)) } : m));

    const [script, setScript] = createSignal(SAMPLE_SQL.postgres);
    const [caret, setCaret] = createSignal({ line: Number(args.statusPosition.split(":")[0]) || 1, col: Number(args.statusPosition.split(":")[1]) || 1 });
    // the real editor and grid in the editor tabs: a console, two table data editors and a read-only DDL view
    const view = (t: EditorTab) =>
      t.kind === "console" ? (
        <SqlEditor
          value={script()}
          onChange={setScript}
          dialect="postgres"
          schema={SHOP_SCHEMA}
          defaultSchema="public"
          sourceLabel="postgres@localhost"
          onCaretChange={(line, col) => setCaret({ line, col })}
          onExecute={(r) => (setResultTab("r1"), notify({ kind: "success", title: "Executed", body: `${r.sql.split("\n")[0]}…`, timeout: 3000 }))}
        />
      ) : t.kind === "table" ? (
        <ResultGrid table={t.id === "customers" ? "customers" : "orders"} rows={t.id === "customers" ? 5000 : 100000} editable pageSize={500} />
      ) : t.kind === "ddl" ? (
        <SqlEditor value={ORDERS_DDL} dialect="postgres" schema={SHOP_SCHEMA} defaultSchema="public" readOnly statementFrame={false} />
      ) : undefined;

    return (
      <Window>
        <AppFrame
          toolbar={
            <MainToolbar
              menu={sampleMenu}
              gearMenu={GEAR_MENU}
              moreToolWindows={moreWindows()}
              toolWindows={TOOL_WINDOW_BUTTONS.slice(0, 3).map((t) => ({ ...t, visible: !!visible()[t.id] }))}
              onToggleToolWindow={toggle}
              searchAction="nav.searchEverywhere"
              menuBarOpen={barOpen()}
              onMenuBarOpenChange={setBarOpen}
              onSearch={() => notify({ kind: "info", title: "Search Everywhere", body: "Type a table, column or action name.", timeout: 4000 })}
            />
          }
          statusBar={
            <StatusBar
              path={[
                { label: "postgres@localhost", icon: "dg/dbms" },
                { label: "shop", icon: "dg/database" },
                { label: "public", icon: "dg/schema" },
                { label: "console", icon: "dg/console" },
              ]}
              position={caret()}
              lineSeparator="LF"
              encoding="UTF-8"
              indent="4 spaces"
              readOnly={false}
              tasks={[]}
              notificationsOpen={false}
              onNotificationsClick={() => notify({ kind: "success", title: "Notifications", body: "3 notifications, none unread.", timeout: 3000 })}
            />
          }
        >
          <Shell
            leftSize={size("left", "explorer")}
            rightSize={size("right", "files")}
            bottomSize={size("bottom", "output")}
            maximized={maximized()}
            onResize={resize}
            left={
              <ToolWindowPanel
                id="explorer"
                title="Database Explorer"
                anchor="left"
                active={active() === "explorer"}
                maximized={maximized() === "left"}
                visible={!!visible().explorer}
                onActivate={() => setActive("explorer")}
                onHide={() => hide("explorer")}
                onToggleMaximize={() => toggleMax("left")}
                toolbar={<ExplorerToolbarPlaceholder />}
                headerActions={
                  <>
                    <ActionButton icon="locate" title="Select Opened File" shortcut="Alt+F1" />
                    <ActionButton icon="expand-all" title="Expand All" onClick={() => void tree.expandAll(3)} />
                    <ActionButton icon="collapse-all" title="Collapse All" onClick={() => tree.collapseAll()} />
                  </>
                }
              >
                <Tree
                  roots={explorerRoots()}
                  loadChildren={explorerLoader(250)}
                  initialExpanded={["ds", "db", "public", "public.tables", "public.orders"]}
                  selectedId="public.orders"
                  ref={(c) => (tree = c)}
                  onActivate={(item, via) => {
                    if (via === "enter" || (item.data as { kind?: string } | undefined)?.kind !== "table") return false;
                    notify({ kind: "info", title: "Open table", body: `${item.id} would open in an editor tab.`, timeout: 3000 });
                    return true;
                  }}
                  onContextMenu={(item, e) =>
                    item &&
                    openMenu(
                      [
                        { label: "New", children: [{ label: "Table", icon: "dg/table" }, { label: "View", icon: "dg/view-virtual" }] },
                        { action: "db.editData" },
                        { action: "db.gotoDdl" },
                        { type: "separator" },
                        { label: "Refresh", shortcut: "Ctrl+F5", icon: "refresh" },
                      ],
                      { x: e.clientX, y: e.clientY },
                    )
                  }
                />
              </ToolWindowPanel>
            }
            right={
              <ToolWindowPanel id="files" title="Files" anchor="right" visible={!!visible().files} onHide={() => hide("files")} active={active() === "files"} onActivate={() => setActive("files")}>
                <div class="dg-placeholder-center">No files</div>
              </ToolWindowPanel>
            }
            bottom={
              <ToolWindowPanel
                id="output"
                title="Database Output"
                anchor="bottom"
                active={active() === "output"}
                maximized={maximized() === "bottom"}
                visible={!!visible().output}
                onActivate={() => setActive("output")}
                onHide={() => hide("output")}
                onToggleMaximize={() => toggleMax("bottom")}
                header={
                  <Tabs
                    variant="result"
                    active={resultTab()}
                    onSelect={setResultTab}
                    items={[
                      { id: "out", title: "Output" },
                      { id: "r1", title: "revenue 1", icon: "dg/table", closeable: true },
                      { id: "r2", title: "orders 2", icon: "dg/table", closeable: true },
                    ]}
                  />
                }
                headerActions={<ActionButton icon="dg/editor-output" title="Open in Editor" />}
              >
                {resultTab() === "out" ? <SampleOutputLog /> : resultTab() === "r1" ? <ResultGrid table="customers" rows={240} editable={false} /> : <ResultGrid table="orders" rows={2000} editable={false} />}
              </ToolWindowPanel>
            }
          >
            <EditorArea {...model.props()} renderView={view} />
          </Shell>
        </AppFrame>
        <AboutDialog
          open={about()}
          onClose={() => setAbout(false)}
          info={{ name: "Datum", version: "1.1.2", buildDate: "2026-12-01T10:00:00.000Z", tauriVersion: null, platform: "Linux", license: "MIT", userAgent: navigator.userAgent }}
        />
      </Window>
    );
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Explorer on the left, editor tabs with the SQL console (Ctrl+Space completes from the shop schema), table data grids (100 000 orders), the output window with result grids " +
          "and a status bar that follows the caret. The hamburger opens the menu bar; the toolbar buttons show and hide the windows.",
      },
    },
  },
};

export const WithFilesDock: Story = {
  args: { showFiles: true },
  parameters: { docs: { description: { story: "The right-hand dock open with the Files window." } } },
};

export const NarrowExplorer: Story = {
  args: { explorerWidth: 220, outputHeight: 180 },
  parameters: { docs: { description: { story: "A narrow explorer and a short output window, as on a small screen." } } },
};
