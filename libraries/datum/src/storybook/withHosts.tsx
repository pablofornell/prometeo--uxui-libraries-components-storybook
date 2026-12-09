/**
 * Storybook decorator: mounts the portal hosts the Datum components talk to (menus, tooltips, notification balloons, the
 * OSD) next to the story, registers the sample actions (so menus show titles and shortcuts) and restores the library
 * settings when the story goes away. Stories only: the library barrel does not export it.
 */
import { type JSX, onCleanup } from "solid-js";
import type { Decorator } from "storybook-solidjs-vite";
import { resetDatum } from "../internal/settings";
import { registerSampleActions } from "../shell/stories-data";
import { MenuHost, closeMenu } from "../ui/Menu";
import { NotificationHost, clearNotifications } from "../ui/Notification";
import { OsdHost } from "../ui/Osd";
import { TooltipHost } from "../ui/Tooltip";

function Hosts(props: { children: JSX.Element }): JSX.Element {
  const dispose = registerSampleActions();
  onCleanup(() => {
    dispose();
    closeMenu();
    clearNotifications();
    resetDatum();
  });
  return (
    <>
      {props.children}
      <MenuHost />
      <TooltipHost />
      <NotificationHost />
      <OsdHost />
    </>
  );
}

export const withHosts: Decorator = (Story) => (
  <Hosts>
    <Story />
  </Hosts>
);
