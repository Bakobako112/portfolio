export const STEP = 1024;

// null = no room left, renumber the column
export function positionBetween(before: number | null, after: number | null): number | null {
  if (before === null && after === null) return STEP;
  if (before === null) return after! - STEP;
  if (after === null) return before + STEP;
  const middle = (before + after) / 2;
  return after - before > 1e-6 && middle > before && middle < after ? middle : null;
}
