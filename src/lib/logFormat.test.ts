import { describe, expect, it } from "vitest";
import { formatElapsed, formatLogMessage, stripEmoji } from "./logFormat";

describe("stripEmoji", () => {
  it.each([
    ["🔐 Navigating to login page…", "Navigating to login page…"],
    ["⏭️  CSC 301 — already assessed, skipping", "CSC 301 — already assessed, skipping"],
    ["ℹ️  AES 598 — Lecturer not assigned", "AES 598 — Lecturer not assigned"],
    ["🎉 All done — 5 completed", "All done — 5 completed"],
    ["❌ Wrong matric number or password", "Wrong matric number or password"],
    ["Plain text stays the same", "Plain text stays the same"],
  ])("%s", (input, expected) => {
    expect(stripEmoji(input)).toBe(expected);
  });

  it("keeps the naira sign and em dashes", () => {
    expect(stripEmoji("₦1,500 — paid")).toBe("₦1,500 — paid");
  });
});

describe("formatLogMessage", () => {
  it("drops the duplicated course-code prefix", () => {
    expect(formatLogMessage("✅ CSC 301 — all assessments done", "CSC 301")).toBe("All assessments done");
  });

  it("leaves messages without the prefix alone", () => {
    expect(formatLogMessage("already assessed, skipping", "CSC 301")).toBe("Already assessed, skipping");
    expect(formatLogMessage("Login successful")).toBe("Login successful");
  });
});

describe("formatElapsed", () => {
  it.each([
    [0, "00:00"],
    [7_400, "00:07"],
    [102_000, "01:42"],
    [-50, "00:00"],
  ])("%i ms → %s", (ms, expected) => {
    expect(formatElapsed(ms)).toBe(expected);
  });
});
