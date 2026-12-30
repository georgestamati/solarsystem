/** Discs below this size are hard to see and get a mark. */
export const TINY_PX = 5;

const LARGEST_PX = 96;

/** Diameter in pixels, next to the largest body in the picture. */
export const toScale = (diameterKm: number, largestKm: number): number =>
  // Anything smaller than 2px would be invisible.
  Math.max(2, Math.round((diameterKm / largestKm) * LARGEST_PX));
