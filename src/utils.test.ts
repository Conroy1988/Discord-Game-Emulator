import { describe, expect, it } from "vitest";
import {
  formatCatalogAge,
  formatElapsed,
  gameInitials,
  validateActivityField,
} from "./utils";

describe("formatElapsed", () => {
  it("formats a complete elapsed timer", () => {
    expect(formatElapsed(3723)).toBe("01:02:03");
  });

  it("never exposes a negative duration", () => {
    expect(formatElapsed(-5)).toBe("00:00:00");
  });
});

describe("gameInitials", () => {
  it("prefers meaningful words", () => {
    expect(gameInitials("The Legend of Zelda")).toBe("LZ");
  });

  it("handles one-word names", () => {
    expect(gameInitials("Control")).toBe("CO");
  });
});

describe("validateActivityField", () => {
  it("accepts blank optional fields", () => {
    expect(validateActivityField(" ")).toBeNull();
  });

  it("rejects single-character fields", () => {
    expect(validateActivityField("x")).toContain("2 characters");
  });
});

describe("formatCatalogAge", () => {
  it("handles an uninitialised catalogue", () => {
    expect(formatCatalogAge(0)).toBe("not yet synced");
  });
});
