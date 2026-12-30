/** Surface map of a planet (or the Sun). The HD variant is meant for full-size display only. */
export const planetTexture = (planet: string, quality: 'sd' | 'hd' = 'sd'): string =>
  `img/planets/${planet}${quality === 'hd' ? '-hd' : ''}.jpg`;

/** Surface map of a moon. */
export const moonTexture = (planet: string, moon: string): string =>
  `img/moons/${planet}/${moon}.jpg`;

/** Wraps a path for use in a CSS `background-image` binding. */
export const cssUrl = (path: string): string => `url("${path}")`;
