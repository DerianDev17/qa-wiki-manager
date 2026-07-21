import { describe, expect, it } from "vitest";

import { formatDuration, formatDurationShort } from "@/utils/formatDuration";


describe("formatDuration", () => {
  it.each([
    [0, "00:00:00"],
    [59, "00:00:59"],
    [3662, "01:01:02"],
    [90061, "25:01:01"],
  ])("formats %i seconds as %s", (seconds, expected) => {
    expect(formatDuration(seconds)).toBe(expected);
  });

  it.each([
    [0, "0m"],
    [3599, "59m"],
    [3600, "1h 0m"],
    [7320, "2h 2m"],
  ])("formats %i seconds as the short value %s", (seconds, expected) => {
    expect(formatDurationShort(seconds)).toBe(expected);
  });
});
