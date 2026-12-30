import { type Moon, type Planet } from '../services/planet-data.service';

export interface ProfileEntry {
  label: string;
  value: string;
}

const HOURS_PER_DAY = 24;
const DAYS_PER_YEAR = 365.25;

const format = (value: number, maximumFractionDigits = 2): string =>
  value.toLocaleString('en-US', { maximumFractionDigits });

/** In the unit that is easiest to picture: hours up to two days, years from two years on. */
export const formatDuration = (hours: number): string => {
  const days = hours / HOURS_PER_DAY;
  if (days < 2) {
    return `${format(hours, 1)} hours`;
  }
  return days < 2 * DAYS_PER_YEAR
    ? `${format(days, 1)} days`
    : `${format(days / DAYS_PER_YEAR, 1)} years`;
};

const km = (value: number): string => `${format(value)} km`;
const degrees = (value: number): string => `${format(value)}°`;
const celsius = (value: number): string => `${format(value)} °C`;

const entry = (
  label: string,
  value: number | undefined,
  toText: (value: number) => string,
): ProfileEntry[] => (value === undefined ? [] : [{ label, value: toText(value) }]);

/** What is known about a body, as rows for a table. */
export const planetProfile = (planet: Planet): ProfileEntry[] => [
  ...entry('Diameter', planet.diameterKm, km),
  ...entry('Rotation period', planet.rotationHours, formatDuration),
  ...entry('Core temperature', planet.coreTemperatureC, celsius),
  ...entry('Surface temperature', planet.surfaceTemperatureC, celsius),
  ...entry('Distance from the Sun', planet.distanceKm, km),
  ...entry('Orbit period', planet.orbitDays, (days) => formatDuration(days * HOURS_PER_DAY)),
  ...entry('Known moons', planet.moonCount, format),
  ...entry('Axis inclination', planet.axialTiltDeg, degrees),
  ...entry('Orbit inclination', planet.inclinationDeg, degrees),
];

export const moonProfile = (moon: Moon): ProfileEntry[] => [
  ...entry('Diameter', moon.diameterKm, km),
  ...entry('Rotation period', moon.rotationHours, formatDuration),
  ...entry('Distance from planet', moon.distanceKm, km),
  ...entry('Orbit period', moon.orbitDays, (days) => formatDuration(days * HOURS_PER_DAY)),
  ...entry('Orbit inclination', moon.inclinationDeg, degrees),
];
