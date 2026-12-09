/** The few types of the app's API layer that the UI components share (copied from `api/types.ts`). */

export type FileStatus =
  | "added"
  | "modified"
  | "deleted"
  | "renamed"
  | "copied"
  | "typeChanged"
  | "untracked"
  | "conflicted"
  | "ignored";

export type RefKind = "head" | "local" | "remote" | "tag" | "stash";

export interface RefLabel {
  kind: RefKind;
  name: string;
  /** True for the checked-out local branch. */
  isCurrent: boolean;
}
