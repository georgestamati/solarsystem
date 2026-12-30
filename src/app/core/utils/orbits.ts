/**
 * Where a planet is on its orbit, seen from north of the Sun. In degrees; "PerCentury" is the
 * change in 36,525 days. These are the approximate elements of NASA's Jet Propulsion Laboratory
 * for 1800 to 2050 (E. M. Standish, "Keplerian Elements for Approximate Positions of the Major
 * Planets"), good to a fraction of a degree.
 */
interface OrbitalElements {
  eccentricity: number;
  /** Mean longitude on 1 January 2000 at noon. */
  longitude: number;
  longitudePerCentury: number;
  /** Direction of the point nearest to the Sun. */
  perihelion: number;
  perihelionPerCentury: number;
}

const elements = (
  eccentricity: number,
  longitude: number,
  longitudePerCentury: number,
  perihelion: number,
  perihelionPerCentury: number,
): OrbitalElements => ({
  eccentricity,
  longitude,
  longitudePerCentury,
  perihelion,
  perihelionPerCentury,
});

const ORBITS: Partial<Record<string, OrbitalElements>> = {
  mercury: elements(0.20563593, 252.2503235, 149472.67411175, 77.45779628, 0.16047689),
  venus: elements(0.00677672, 181.9790995, 58517.81538729, 131.60246718, 0.00268329),
  earth: elements(0.01671123, 100.46457166, 35999.37244981, 102.93768193, 0.32327364),
  mars: elements(0.0933941, -4.55343205, 19140.30268499, -23.94362959, 0.44441088),
  jupiter: elements(0.04838624, 34.39644051, 3034.74612775, 14.72847983, 0.21252668),
  saturn: elements(0.05386179, 49.95424423, 1222.49362201, 92.59887831, -0.41897216),
  uranus: elements(0.04725744, 313.23810451, 428.48202785, 170.9542763, 0.40805281),
  neptune: elements(0.00859048, -55.12002969, 218.45945325, 44.96476227, -0.32241464),
};

const J2000 = Date.UTC(2000, 0, 1, 12);
const MS_PER_CENTURY = 36_525 * 24 * 60 * 60 * 1000;
const RADIANS = Math.PI / 180;

/** Into the range from 0 up to 360. */
const normalize = (degrees: number): number => ((degrees % 360) + 360) % 360;

/** The direction of a planet from the Sun in degrees, or 0 for anything else. */
export const heliocentricLongitude = (name: string, time: Date): number => {
  const orbit = ORBITS[name];
  if (!orbit) {
    return 0;
  }
  const { eccentricity } = orbit;
  const centuries = (time.getTime() - J2000) / MS_PER_CENTURY;
  const perihelion = orbit.perihelion + orbit.perihelionPerCentury * centuries;
  const longitude = orbit.longitude + orbit.longitudePerCentury * centuries;

  // Planets are faster near the Sun. Kepler's equation, solved step by step:
  const meanAnomaly = normalize(longitude - perihelion) * RADIANS;
  let eccentricAnomaly = meanAnomaly;
  for (let step = 0; step < 10; step++) {
    eccentricAnomaly = meanAnomaly + eccentricity * Math.sin(eccentricAnomaly);
  }
  const trueAnomaly =
    2 *
    Math.atan2(
      Math.sqrt(1 + eccentricity) * Math.sin(eccentricAnomaly / 2),
      Math.sqrt(1 - eccentricity) * Math.cos(eccentricAnomaly / 2),
    );
  return normalize(trueAnomaly / RADIANS + perihelion);
};
