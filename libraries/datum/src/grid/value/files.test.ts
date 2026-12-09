// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { MAX_VALUE_BYTES } from "./bytes";
import { loadValue } from "./files";

describe("loadValue", () => {
  it("resolves null when the user cancelled", async () => {
    expect(await loadValue(async () => null)).toBeNull();
  });

  it("reads a file within the cap", async () => {
    const read = vi.fn(async () => new Uint8Array([1, 2, 3]));
    expect(await loadValue(async () => ({ name: "a.bin", size: 3, read }))).toEqual({ name: "a.bin", bytes: new Uint8Array([1, 2, 3]) });
  });

  it("rejects above the cap without reading the file", async () => {
    const read = vi.fn(async () => new Uint8Array());
    await expect(loadValue(async () => ({ name: "big.bin", size: MAX_VALUE_BYTES + 1, read }))).rejects.toThrow(/larger than 32 MB/);
    expect(read).not.toHaveBeenCalled();
  });
});
