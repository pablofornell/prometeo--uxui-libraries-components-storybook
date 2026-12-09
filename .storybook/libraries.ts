/** Library registry: one entry per `libraries/<id>/package.json` (plan D13). No code change to add a library. */
import { libraryIdFromPath } from './library-path.ts';

export { libraryIdFromPath };

export interface LibraryManifest {
  displayName: string;
  source: { repo: string; path: string; commit: string };
  framework: string;
  originalFramework: string;
  accent: string;
}

export interface Library {
  id: string;
  name: string;
  version: string;
  description: string;
  uulcs: LibraryManifest;
}

interface PackageJson {
  name?: string;
  version?: string;
  description?: string;
  uulcs?: Partial<LibraryManifest>;
}

const packages = import.meta.glob<PackageJson>('../libraries/*/package.json', { eager: true, import: 'default' });

const libraries: Library[] = Object.entries(packages)
  .flatMap(([path, pkg]) => {
    const id = libraryIdFromPath(path.replace('../', ''));
    if (!id) return [];
    const m = pkg.uulcs ?? {};
    return [
      {
        id,
        name: pkg.name ?? `@uulcs/${id}`,
        version: pkg.version ?? '0.0.0',
        description: pkg.description ?? '',
        uulcs: {
          displayName: m.displayName ?? id,
          source: { repo: m.source?.repo ?? '', path: m.source?.path ?? '', commit: m.source?.commit ?? '' },
          framework: m.framework ?? 'solid',
          originalFramework: m.originalFramework ?? m.framework ?? 'solid',
          accent: m.accent ?? '#7c8cff',
        },
      },
    ];
  })
  .sort((a, b) => a.uulcs.displayName.localeCompare(b.uulcs.displayName));

export const getLibraries = (): Library[] => libraries;
