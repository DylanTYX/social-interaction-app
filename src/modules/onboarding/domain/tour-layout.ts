export interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface Size {
  width: number;
  height: number;
}

const OUTLINE_PADDING = 6;
const OUTLINE_MARGIN = 6;
const TOOLTIP_GAP = 16;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(min, value), max);

export function outlineBox(target: Box, viewport: Size): Box {
  const top = Math.max(OUTLINE_MARGIN, target.top - OUTLINE_PADDING);
  const left = Math.max(OUTLINE_MARGIN, target.left - OUTLINE_PADDING);
  const right = Math.min(
    viewport.width - OUTLINE_MARGIN,
    target.left + target.width + OUTLINE_PADDING,
  );
  const bottom = Math.min(
    viewport.height - OUTLINE_MARGIN,
    target.top + target.height + OUTLINE_PADDING,
  );
  return { top, left, width: right - left, height: bottom - top };
}

/**
 * Where the tooltip goes: centred with no target, beside one at the left edge
 * so it doesn't cover the links below, otherwise under it, or above if there is
 * no room.
 */
export function tooltipPosition(
  box: Box | null,
  tooltip: Size,
  viewport: Size,
): { top: number; left: number } {
  if (!box) {
    return {
      top: (viewport.height - tooltip.height) / 2,
      left: (viewport.width - tooltip.width) / 2,
    };
  }

  const clampTop = (top: number) =>
    clamp(top, TOOLTIP_GAP, viewport.height - tooltip.height - TOOLTIP_GAP);
  const beside = box.left + box.width + TOOLTIP_GAP;
  const fitsBeside = beside + tooltip.width <= viewport.width - TOOLTIP_GAP;
  if (box.left < viewport.width / 3 && fitsBeside) {
    return { top: clampTop(box.top), left: beside };
  }

  const below = box.top + box.height + TOOLTIP_GAP;
  const fitsBelow = below + tooltip.height <= viewport.height - TOOLTIP_GAP;
  return {
    top: fitsBelow ? below : clampTop(box.top - TOOLTIP_GAP - tooltip.height),
    left: clamp(
      box.left,
      TOOLTIP_GAP,
      viewport.width - tooltip.width - TOOLTIP_GAP,
    ),
  };
}
