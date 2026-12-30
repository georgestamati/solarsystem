/**
 * The bodies that have a page. Known up front, unlike the rest of their data, so that
 * the router can tell a planet from a mistyped address without waiting for a request.
 */
export const PLANET_NAMES: readonly string[] = [
  'sun',
  'mercury',
  'venus',
  'earth',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
];

export const titleCase = (name: string): string => name.charAt(0).toUpperCase() + name.slice(1);
