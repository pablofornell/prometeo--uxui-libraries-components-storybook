/** Realistic sample data shared by the DeepGit stories (repositories, refs, files, authors). */
import type { IconName } from "../components/icons";
import type { FileStatus, RefLabel } from "../types";

export const REPOS = ["api-gateway", "ledger-service", "refunds-worker", "web-checkout", "shared-proto", "docs-site"];

export const AUTHORS = [
  { name: "Lucía Martín", email: "lucia.martin@acme.dev" },
  { name: "Noah Fischer", email: "noah.fischer@acme.dev" },
  { name: "Marta Kowalczyk", email: "marta.kowalczyk@acme.dev" },
  { name: "Tomás Rivera", email: "tomas.rivera@acme.dev" },
  { name: "Aiko Tanaka", email: "aiko.tanaka@acme.dev" },
];

export const BRANCH_TREE: BranchNode[] = [
  {
    id: "local",
    label: "Local",
    icon: "branch",
    kids: [
      { id: "main", label: "main", icon: "branch" },
      {
        id: "feature",
        label: "feature",
        icon: "folder",
        kids: [
          { id: "feature/PAY-2318-refunds", label: "PAY-2318-refunds", icon: "branch" },
          { id: "feature/PAY-2331-sepa-mandates", label: "PAY-2331-sepa-mandates", icon: "branch" },
          { id: "feature/ui", label: "ui", icon: "folder", kids: [{ id: "feature/ui/dark-mode", label: "dark-mode", icon: "branch" }] },
        ],
      },
      { id: "release/2.4", label: "release/2.4", icon: "branch" },
    ],
  },
  {
    id: "remote",
    label: "Remotes",
    icon: "remote",
    kids: [
      {
        id: "origin",
        label: "origin",
        icon: "remote",
        kids: [
          { id: "origin/main", label: "main", icon: "branch" },
          { id: "origin/feature/PAY-2318-refunds", label: "feature/PAY-2318-refunds", icon: "branch" },
        ],
      },
    ],
  },
  { id: "tags", label: "Tags", icon: "tag", kids: [{ id: "v2.4.0", label: "v2.4.0", icon: "tag" }, { id: "v2.3.1", label: "v2.3.1", icon: "tag" }] },
];

export interface BranchNode {
  id: string;
  label: string;
  icon: IconName;
  kids?: BranchNode[];
}

export const REF_CURRENT: RefLabel = { kind: "local", name: "feature/PAY-2318-refunds", isCurrent: true };
export const REF_REMOTE: RefLabel = { kind: "remote", name: "origin/feature/PAY-2318-refunds", isCurrent: false };
export const REF_TAG: RefLabel = { kind: "tag", name: "v2.4.0", isCurrent: false };

export const FILES: { path: string; status: FileStatus }[] = [
  { path: "src/refunds/controller.rs", status: "modified" },
  { path: "src/refunds/model.rs", status: "added" },
  { path: "migrations/0042_add_refund_reason.sql", status: "added" },
  { path: "src/legacy/refund_v1.rs", status: "deleted" },
  { path: "src/payments/gateway.rs", status: "renamed" },
  { path: "Cargo.lock", status: "conflicted" },
  { path: "notes/todo.md", status: "untracked" },
];

const COMMIT_SUBJECTS = [
  "Add refund reason to the ledger entry",
  "Fix rounding of partial refunds",
  "Bump tokio to 1.41",
  "Refactor gateway retries",
  "Document the SEPA mandate flow",
  "Merge branch 'main' into feature/PAY-2318-refunds",
];

export const commitRow = (i: number): { oid: string; subject: string; author: (typeof AUTHORS)[number] } => {
  let h = (i + 1) * 2654435761;
  let oid = "";
  for (let k = 0; k < 7; k++) {
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    oid += (h & 15).toString(16);
  }
  return { oid, subject: COMMIT_SUBJECTS[i % COMMIT_SUBJECTS.length], author: AUTHORS[i % AUTHORS.length] };
};
