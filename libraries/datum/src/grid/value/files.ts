/**
 * The value viewer's file access: save a value to a file the user picks, and load a file the user picks into a cell.
 * In the app the backend showed its own dialogs and read / wrote the paths they returned (`choose_value_save_path`,
 * `choose_value_file`); in the library the host does that through the `ValueEditor` callbacks below (a browser host can
 * use a download link and an `<input type="file">`). Without a callback the matching button is not shown.
 */
import { MAX_VALUE_BYTES } from "./bytes";

/** A file read into memory: its name and its bytes. */
export interface ValueFile {
  name: string;
  bytes: Uint8Array;
}

/**
 * A file the user picked, not read yet: the viewer checks `size` against the 32 MB cap before it calls `read`, so an
 * oversized file is never loaded into memory (with a browser `File`: `{ name: f.name, size: f.size, read: async () => new Uint8Array(await f.arrayBuffer()) }`).
 */
export interface PickedValueFile {
  name: string;
  /** Size in bytes. */
  size: number;
  /** Reads the whole file; called only when `size` is within the cap. */
  read: () => Promise<Uint8Array>;
}

/** Save `bytes` as `<name>.<ext>` (the host asks where). Resolves `false` when the user cancelled. */
export type SaveValueFile = (name: string, ext: string, bytes: Uint8Array) => Promise<boolean>;

/** Ask for a file (without reading it). Resolves `null` when the user cancelled. */
export type LoadValueFile = () => Promise<PickedValueFile | null>;

/** Save through the host's callback. */
export async function saveValue(save: SaveValueFile, name: string, ext: string, bytes: Uint8Array): Promise<boolean> {
  return save(name, ext, bytes);
}

/** Load through the host's callback; rejects above the 32 MB cap (a cell cannot hold more) before the file is read. */
export async function loadValue(load: LoadValueFile): Promise<ValueFile | null> {
  const file = await load();
  if (!file) return null;
  if (file.size > MAX_VALUE_BYTES) throw new Error(`${file.name} is larger than 32 MB: it cannot be stored in a cell`);
  const bytes = await file.read();
  if (bytes.length > MAX_VALUE_BYTES) throw new Error(`${file.name} is larger than 32 MB: it cannot be stored in a cell`);
  return { name: file.name, bytes };
}
