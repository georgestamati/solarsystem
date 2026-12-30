export const EARTH_DIAMETER_KM = 12_756;

/** Discs below this size are hard to see and get a mark. */
export const TINY_PX = 5;

/** Diameter in pixels when the largest body in the picture is `maxPx` wide. */
export const toScale = (diameterKm: number, largestKm: number, maxPx: number): number =>
  // Anything smaller than 2px would be invisible.
  Math.max(2, Math.round((diameterKm / largestKm) * maxPx));
