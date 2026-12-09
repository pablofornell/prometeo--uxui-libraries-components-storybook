/** `libraries/<id>/` at the start of a repo-relative path (story importPath `./libraries/<id>/...`, glob keys). */
export const LIBRARY_PATH = /^(?:\.\/)?libraries\/([a-z][a-z0-9-]*)\//;

/**
 * Library id of a path under `libraries/<id>/`, or `undefined` for anything else.
 * Paths are read relative to the repo: give `root` (the repo directory) for absolute paths, so a repo cloned
 * under some other `libraries/` folder (e.g. `/srv/libraries/x/<repo>`) still resolves to its own libraries.
 */
export function libraryIdFromPath(path: string | undefined | null, root?: string): string | undefined {
  if (!path) return undefined;
  let rel = path.replace(/\\/g, '/');
  if (root) {
    const base = root.replace(/\\/g, '/').replace(/\/?$/, '/');
    if (!rel.startsWith(base)) return undefined;
    rel = rel.slice(base.length);
  }
  return rel.match(LIBRARY_PATH)?.[1];
}
