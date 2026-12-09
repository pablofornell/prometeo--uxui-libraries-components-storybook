import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { withHosts } from "../storybook/withHosts";
import { FILES, REF_CURRENT, REF_REMOTE, REF_TAG, REPOS } from "../storybook/data";
import type { FileStatus } from "../types";
import { AheadBehind, RefPill, RefPills, RepoChip, RepoIcon, StatusLetter } from "./GitBits";

const meta = {
  title: "DeepGit/Git/GitBits",
  component: RefPill,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Small Git display parts shared by the log, sidebar, details panel and repository matrix. `RefPill` labels a ref by kind (HEAD, local, remote, tag, stash; `synced` adds the cloud mark when a local branch matches its upstream) and `RefPills` lists a commit's refs with a \"+N\" overflow. `RepoChip` / `RepoIcon` name a repository, `AheadBehind` shows commits ahead of and behind the upstream (nothing at 0 / 0), and `StatusLetter` is the coloured one-letter file status (A, M, D, R…).",
      },
    },
  },
  args: { label: REF_CURRENT, synced: false },
  argTypes: {
    label: { control: "object", description: "`{ kind: \"head\" | \"local\" | \"remote\" | \"tag\" | \"stash\", name, isCurrent }`" },
    synced: { control: "boolean" },
  },
} satisfies Meta<typeof RefPill>;

export default meta;
type Story = StoryObj<typeof meta>;

const row = { display: "flex", gap: "12px", "align-items": "center", "flex-wrap": "wrap" } as const;
const col = { display: "flex", "flex-direction": "column", gap: "14px", "align-items": "flex-start" } as const;

export const Playground: Story = {};

export const RefPillKinds: Story = {
  parameters: { docs: { description: { story: "Every ref kind: HEAD, current and other local branches (one synced), remote, tag, stash." } } },
  render: () => (
    <div style={row}>
      <RefPill label={{ kind: "head", name: "HEAD", isCurrent: true }} />
      <RefPill label={REF_CURRENT} />
      <RefPill label={{ kind: "local", name: "main", isCurrent: false }} />
      <RefPill label={{ kind: "local", name: "release/2.4", isCurrent: false }} synced />
      <RefPill label={REF_REMOTE} />
      <RefPill label={REF_TAG} />
      <RefPill label={{ kind: "stash", name: "stash@{0}", isCurrent: false }} />
    </div>
  ),
};

export const RefPillsOfACommit: Story = {
  parameters: { docs: { description: { story: "The refs of one commit; the last row caps them at `max={2}` and folds the rest into \"+N\"." } } },
  render: () => (
    <div style={col}>
      <RefPills refs={[REF_CURRENT, REF_REMOTE, REF_TAG]} />
      <RefPills refs={[{ kind: "local", name: "main", isCurrent: false }, { kind: "remote", name: "origin/main", isCurrent: false }]} />
      <RefPills refs={[{ kind: "head", name: "HEAD", isCurrent: true }, { kind: "stash", name: "stash@{0}", isCurrent: false }]} />
      <RefPills refs={[REF_REMOTE, REF_TAG, { kind: "tag", name: "v2.3.1", isCurrent: false }, { kind: "tag", name: "v2.3.0", isCurrent: false }]} max={2} />
    </div>
  ),
};

export const RepoChips: Story = {
  parameters: { docs: { description: { story: "Repository chips, and the bare `RepoIcon` next to a name." } } },
  render: () => (
    <div style={row}>
      {REPOS.map((name) => <RepoChip name={name} />)}
      <span style={{ display: "inline-flex", gap: "6px", "align-items": "center" }}><RepoIcon /> api-gateway</span>
    </div>
  ),
};

export const AheadBehindCapsules: Story = {
  parameters: { docs: { description: { story: "Ahead only, behind only, diverged; 0 / 0 renders nothing." } } },
  render: () => (
    <div style={row}>
      <AheadBehind ahead={3} behind={0} upstream="origin/main" />
      <AheadBehind ahead={0} behind={12} upstream="origin/main" />
      <AheadBehind ahead={2} behind={1} upstream="origin/feature/PAY-2318-refunds" />
      <span class="dg-muted">(0 / 0 renders nothing)</span>
      <AheadBehind ahead={0} behind={0} />
    </div>
  ),
};

export const StatusLetters: Story = {
  parameters: { docs: { description: { story: "All nine file statuses, then the letters in a changed-files list." } } },
  render: () => {
    const all: FileStatus[] = ["added", "modified", "deleted", "renamed", "copied", "typeChanged", "untracked", "conflicted", "ignored"];
    return (
      <div style={col}>
        <div style={row}>{all.map((s) => <span style={{ display: "inline-flex", gap: "6px", "align-items": "center" }}><StatusLetter status={s} /><span class="dg-muted">{s}</span></span>)}</div>
        <div style={{ display: "flex", "flex-direction": "column", gap: "4px" }}>
          {FILES.map((f) => <span style={{ display: "inline-flex", gap: "8px" }}><StatusLetter status={f.status} /><span class="dg-mono">{f.path}</span></span>)}
        </div>
      </div>
    );
  },
};
