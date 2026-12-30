/** Undefined while the build writes the pages as HTML, where there is no screen to ask. */
export const mediaQuery = (query: string): MediaQueryList | undefined =>
  typeof matchMedia === 'undefined' ? undefined : matchMedia(query);
