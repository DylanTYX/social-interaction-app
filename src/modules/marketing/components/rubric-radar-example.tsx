"use client";

import {
  buildRadarAxes,
  DimensionRadar,
} from "@/modules/assessment/components/dimension-radar";
import { EXAMPLE_ANALYSES } from "@/modules/marketing/domain/landing-examples";

/**
 * The report's dimension profile for the example round, drawn by the report's
 * own component.
 */
export function RubricRadarExample() {
  const axes = buildRadarAxes(EXAMPLE_ANALYSES, false);
  if (!axes) return null;
  return (
    <DimensionRadar axes={axes} className="mx-auto h-auto w-full max-w-xs" />
  );
}
