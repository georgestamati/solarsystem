/**
 * Where a planet is on its orbit, seen from north of the Sun. In degrees; "PerCentury" is the
 * change in 36,525 days. These are the approximate elements of NASA's Jet Propulsion Laboratory
 * for 3000 BC to 3000 AD (E. M. Standish, "Keplerian Elements for Approximate Positions of the
 * Major Planets"), good to a fraction of a degree.
 */
interface OrbitalElements {
  eccentricity: number;
  eccentricityPerCentury: number;
  /** Mean longitude on 1 January 2000 at noon. */
  longitude: number;
  longitudePerCentury: number;
  /** Direction of the point nearest to the Sun. */
  perihelion: number;
  perihelionPerCentury: number;
  /** The giants pull at each other: b, c, s and f of a correction bT² + c·cos(fT) + s·sin(fT). */
  pull?: [b: number, c: number, s: number, f: number];
}

const elements = (
  [eccentricity, eccentricityPerCentury]: [number, number],
  [longitude, longitudePerCentury]: [number, number],
  [perihelion, perihelionPerCentury]: [number, number],
  pull?: OrbitalElements['pull'],
): OrbitalElements => ({
  eccentricity,
  eccentricityPerCentury,
  longitude,
  longitudePerCentury,
  perihelion,
  perihelionPerCentury,
  ...(pull && { pull }),
});

const ORBITS: Partial<Record<string, OrbitalElements>> = {
  mercury: elements(
    [0.20563661, 0.00002123],
    [252.25166724, 149472.67486623],
    [77.45771895, 0.15940013],
  ),
  venus: elements(
    [0.00676399, -0.00005107],
    [181.9797085, 58517.8156026],
    [131.76755713, 0.05679648],
  ),
  earth: elements(
    [0.01673163, -0.00003661],
    [100.46691572, 35999.37306329],
    [102.93005885, 0.3179526],
  ),
  mars: elements(
    [0.09336511, 0.00009149],
    [-4.56813164, 19140.29934243],
    [-23.91744784, 0.45223625],
  ),
  jupiter: elements(
    [0.0485359, 0.00018026],
    [34.33479152, 3034.90371757],
    [14.27495244, 0.18199196],
    [-0.00012452, 0.0606406, -0.35635438, 38.35125],
  ),
  saturn: elements(
    [0.05550825, -0.00032044],
    [50.07571329, 1222.11494724],
    [92.86136063, 0.54179478],
    [0.00025899, -0.13434469, 0.87320147, 38.35125],
  ),
  uranus: elements(
    [0.0468574, -0.0000155],
    [314.20276625, 428.49512595],
    [172.43404441, 0.09266985],
    [0.00058331, -0.97731848, 0.17689245, 7.67025],
  ),
  neptune: elements(
    [0.00895439, 0.00000818],
    [304.22289287, 218.46515314],
    [46.68158724, 0.01009938],
    [-0.00041348, 0.68346318, -0.10162547, 7.67025],
  ),
};

const J2000 = Date.UTC(2000, 0, 1, 12);
export const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DAYS_PER_CENTURY = 36_525;
const RADIANS = Math.PI / 180;

/** Into the range from 0 up to 360. */
const normalize = (degrees: number): number => ((degrees % 360) + 360) % 360;

const daysSince2000 = (time: Date): number => (time.getTime() - J2000) / MS_PER_DAY;

/** The direction of a planet from the Sun in degrees, or 0 for anything else. */
export const heliocentricLongitude = (name: string, time: Date): number => {
  const orbit = ORBITS[name];
  if (!orbit) {
    return 0;
  }
  const centuries = daysSince2000(time) / DAYS_PER_CENTURY;
  const eccentricity = orbit.eccentricity + orbit.eccentricityPerCentury * centuries;
  const perihelion = orbit.perihelion + orbit.perihelionPerCentury * centuries;
  const longitude = orbit.longitude + orbit.longitudePerCentury * centuries;
  const [b, c, s, f] = orbit.pull ?? [0, 0, 0, 0];
  const angle = f * centuries * RADIANS;
  const correction = b * centuries ** 2 + c * Math.cos(angle) + s * Math.sin(angle);

  // Planets are faster near the Sun. Kepler's equation, solved step by step:
  const meanAnomaly = normalize(longitude - perihelion + correction) * RADIANS;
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

/** The direction of the Moon from the Earth in degrees, on average: up to 7° off. */
export const moonLongitude = (time: Date): number =>
  normalize(218.316 + 13.176396 * daysSince2000(time));
