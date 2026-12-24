import { describe, expect, it } from "vitest";

import {
  formatSet,
  formatSetList,
  getPlannedSetCount,
  normalizeDecimal,
  stepValue,
} from "./set-format";

describe("set formatting", () => {
  it("formats sets per unit", () => {
    expect(formatSet("kg", { reps: 8, weight: 62.5 })).toBe("62.5 kg × 8");
    expect(formatSet("bodyweight", { reps: 8, weight: 0 })).toBe(
      "Bodyweight × 8",
    );
    expect(formatSet("bodyweight", { reps: 8, weight: -10 })).toBe(
      "−10 kg × 8",
    );
    expect(formatSet("time", { reps: 1, weight: 90 })).toBe("90 sec × 1");
    expect(formatSet("kg", { reps: null, weight: 60 })).toBe("Not recorded");
  });

  it("repeats the load only where it changes", () => {
    expect(
      formatSetList("kg", [
        { reps: 7, weight: 64 },
        { reps: 6, weight: 64 },
        { reps: 5, weight: 60 },
      ]),
    ).toBe("64 kg × 7, 6, 60 kg × 5");
  });

  it("reads the planned set count from free text", () => {
    expect(getPlannedSetCount("4 x 6-8")).toBe(4);
    expect(getPlannedSetCount("3×10")).toBe(3);
    expect(getPlannedSetCount("AMRAP")).toBeNull();
    expect(getPlannedSetCount(null)).toBeNull();
  });

  it("steps values and accepts a decimal comma", () => {
    expect(normalizeDecimal(" 62,5 ")).toBe("62.5");
    expect(stepValue("62,5", 2.5, 0)).toBe("65");
    expect(stepValue("1", -2.5, 0)).toBe("0");
    expect(stepValue("0", -2.5, null)).toBe("-2.5");
    expect(stepValue("", 1, 1)).toBe("1");
  });
});
