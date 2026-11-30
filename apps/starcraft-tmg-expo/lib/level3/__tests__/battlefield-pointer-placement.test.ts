import { describe, expect, it } from "vitest";
import { baseCenterBounds, constrainPointerLanding } from "@/components/battlefield/battlefield-pointer-placement";

const board = { widthMilliInches: 54000, heightMilliInches: 36000 };
const point = (xMilliInches: number, yMilliInches: number) => ({ xMilliInches, yMilliInches });
const bounds = baseCenterBounds({
  ...point(0, 0), baseShape: "round", baseWidthMilliInches: 3937,
  baseDepthMilliInches: 3937, baseRotationDegrees: 0, localVerticesMilliInches: [],
}, board)!;
const reach = { origin: point(-1969, 18000), maximum: 7000 };

describe("battlefield landing assistance", () => {
  it("keeps the whole Zagara base inside the table when the pointer leaves the edge", () => {
    expect(constrainPointerLanding(point(-800, 18000), bounds, reach)).toEqual({
      raw: point(-800, 18000), landing: point(1969, 18000), issues: ["board"],
    });
  });

  it("clips an over-range straight drag to the allowance measured from outside", () => {
    expect(constrainPointerLanding(point(13000, 18000), bounds, reach).landing).toEqual(point(5031, 18000));
  });

  it("clamps the two active constraints together near the edge of the circular area", () => {
    const result = constrainPointerLanding(point(1000, 26000), bounds, reach);
    expect(result.issues).toEqual(["board", "range"]);
    expect(result.landing).toEqual(point(1969, 23787));
  });

  it("handles perpendicular-only entries and a base too large for the available allowance", () => {
    const raw = point(3000, 18400);
    expect(constrainPointerLanding(raw, bounds, reach, { axis: "y", coordinate: 18000 }).landing).toEqual(point(3000, 18000));
    expect(constrainPointerLanding(raw, bounds, { ...reach, maximum: 3000 }).landing).toBeNull();
  });
});
