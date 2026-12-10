/**
 * pieLabels.js - v0.14.0 (task 9c; November feedback 27c): where to write
 * the count and percentage inside a pie's slices.
 *
 * Only slices that are at least MIN_SHARE of the pie get a label; smaller
 * ones keep the legend only (it always lists every slice). A label sits on
 * the middle of its slice, at LABEL_RADIUS of the radius; a pie of one
 * slice is labelled in the centre.
 */
export const MIN_SHARE = 0.08;
export const LABEL_RADIUS = 0.62;

/**
 * slices: [{ count }], in drawing order, starting at the top and going
 * clockwise (as PieChart draws them). Returns one entry per slice:
 * { x, y } for a label, or null for a slice too small to hold one.
 */
export function pieLabelSpots(slices, cx, cy, r) {
  const circle = slices.reduce((a, s) => a + s.count, 0);
  if (!circle) return slices.map(() => null);
  if (slices.length === 1) return [{ x: cx, y: cy }];
  let angle = -Math.PI / 2;
  return slices.map((s) => {
    const share = s.count / circle;
    const mid = angle + share * Math.PI;
    angle += share * Math.PI * 2;
    if (share < MIN_SHARE) return null;
    return { x: cx + r * LABEL_RADIUS * Math.cos(mid), y: cy + r * LABEL_RADIUS * Math.sin(mid) };
  });
}
