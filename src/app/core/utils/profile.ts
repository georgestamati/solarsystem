import { isStar, type Moon, type Planet, type Star } from '../services/planet-data.service';

export interface ProfileEntry {
  label: string;
  value: string;
}

const HOURS_PER_DAY = 24;
export const DAYS_PER_YEAR = 365.25;

export const format = (value: number, maximumFractionDigits = 2): string =>
  value.toLocaleString('en-US', { maximumFractionDigits });

/** In the unit that is easiest to picture: hours from two hours to two days, for example. */
export const formatDuration = (hours: number): string => {
  const minutes = hours * 60;
  if (minutes < 2) {
    const seconds = format(minutes * 60, 1);
    return `${seconds} ${seconds === '1' ? 'second' : 'seconds'}`;
  }
  if (hours < 2) {
    return `${format(minutes, 1)} minutes`;
  }
  const days = hours / HOURS_PER_DAY;
  if (days < 2) {
    return `${format(hours, 1)} hours`;
  }
  return days < 2 * DAYS_PER_YEAR
    ? `${format(days)} days`
    : `${format(days / DAYS_PER_YEAR, 1)} years`;
};

const km = (value: number): string => `${format(value)} km`;
const degrees = (value: number): string => `${format(value)}°`;
const celsius = (value: number): string => `${format(value)} °C`;

const orbitPeriod = (days: number): string => formatDuration(days * HOURS_PER_DAY);

/** What is known about a body, as rows for a table. */
export const planetProfile = (body: Star | Planet): ProfileEntry[] => [
  { label: 'Diameter', value: km(body.diameterKm) },
  { label: 'Rotation period', value: formatDuration(body.rotationHours) },
  ...(isStar(body)
    ? [
        { label: 'Core temperature', value: celsius(body.coreTemperatureC) },
        { label: 'Surface temperature', value: celsius(body.surfaceTemperatureC) },
      ]
    : [
        { label: 'Distance from the Sun', value: km(body.distanceKm) },
        { label: 'Orbit period', value: orbitPeriod(body.orbitDays) },
        { label: 'Gravity', value: `${format(body.gravity)} m/s²` },
        { label: 'Known moons', value: format(body.moonCount) },
        { label: 'Axial tilt', value: degrees(body.axialTiltDeg) },
        { label: 'Orbit inclination', value: degrees(body.inclinationDeg) },
      ]),
];

export const moonProfile = (moon: Moon): ProfileEntry[] => [
  { label: 'Diameter', value: km(moon.diameterKm) },
  { label: 'Rotation period', value: formatDuration(moon.rotationHours) },
  { label: 'Distance from planet', value: km(moon.distanceKm) },
  { label: 'Orbit period', value: orbitPeriod(moon.orbitDays) },
  { label: 'Orbit inclination', value: degrees(moon.inclinationDeg) },
];
