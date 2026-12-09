// @vitest-environment node
import { describe, expect, it } from "vitest";
import { alertText } from "./alertsCore";

describe("alertText", () => {
  it("joins a title and a body in one sentence", () => {
    expect(alertText("Push rejected by origin", "Pull, then push again.")).toBe("Push rejected by origin. Pull, then push again.");
    expect(alertText("Could not push.", "Offline")).toBe("Could not push. Offline");
    expect(alertText("Failed", undefined)).toBe("Failed");
  });
});
