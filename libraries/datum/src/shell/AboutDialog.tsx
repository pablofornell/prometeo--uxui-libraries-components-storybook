import { For, type JSX, Show, createSignal, onCleanup } from "solid-js";
// The full cut of the mark (copied from the app's src-tauri/icons/logo.svg): the favicon is the small cut for 16-64px
// and its rounded tile clips the orange grid at the bottom edge, which shows when it is drawn large.
import defaultLogoUrl from "../assets/logo.svg";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { copyText } from "../ui/clipboard";
import { COPIED_FEEDBACK_MS } from "../ui/CopyButton";
import { type AboutInfo, aboutRows, formatVersionInfo } from "./aboutInfo";

export interface AboutDialogProps {
  /** The dialog is shown while true. */
  open: boolean;
  onClose: () => void;
  /** What the dialog lists (the app read version, build date and license from package.json at build time). */
  info: AboutInfo;
  /** Line under the product name. */
  tagline?: string;
  /** The mark; defaults to the bundled Datum logo. */
  logoUrl?: string;
}

export function AboutDialog(props: AboutDialogProps): JSX.Element {
  return (
    <Show when={props.open}>
      <AboutContent {...props} />
    </Show>
  );
}

function AboutContent(props: AboutDialogProps): JSX.Element {
  const [copied, setCopied] = createSignal<"idle" | "done" | "failed">("idle");
  let timer = 0;
  onCleanup(() => window.clearTimeout(timer));
  const copy = async () => {
    setCopied((await copyText(formatVersionInfo(props.info))) ? "done" : "failed");
    window.clearTimeout(timer);
    timer = window.setTimeout(() => setCopied("idle"), COPIED_FEEDBACK_MS);
  };
  return (
    <Dialog
      title={`About ${props.info.name}`}
      width={620}
      flush
      onClose={props.onClose}
      footerLeft={<Button onClick={() => void copy()}>{copied() === "done" ? "Copied" : copied() === "failed" ? "Copy failed" : "Copy version info"}</Button>}
      buttons={[{ label: "OK", primary: true, run: props.onClose }]}
    >
      <div class="dg-about">
        <div class="dg-about-hero">
          <img class="dg-about-logo" src={props.logoUrl ?? defaultLogoUrl} alt="" width="136" height="136" draggable={false} />
        </div>
        <div class="dg-about-main">
          <div class="dg-about-name">{props.info.name}</div>
          <div class="dg-about-tagline">{props.tagline ?? "A lightweight database client."}</div>
          <dl class="dg-about-rows">
            <For each={aboutRows(props.info)}>
              {([label, value]) => (
                <>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </>
              )}
            </For>
          </dl>
        </div>
      </div>
    </Dialog>
  );
}
