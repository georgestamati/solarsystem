import { heliocentricLongitude, MS_PER_DAY } from './orbits';

/** A day on which a planet and the Earth are in the same direction from the Sun. */
export interface Alignment {
  planet: string;
  time: Date;
  /** Whether the planet is then between the Earth and the Sun, rather than behind the Earth. */
  isInner: boolean;
}

const INNER = ['mercury', 'venus'];
const OUTER = ['mars', 'jupiter', 'saturn', 'uranus', 'neptune'];

/** In five days, even Mercury gains no more than 30 degrees on the Earth. */
const STEP_MS = 5 * MS_PER_DAY;
const PRECISION_MS = 60_000;

/** From -180 to 180 degrees: how far a planet is ahead of the Earth. */
const lead = (planet: string, time: number): number => {
  const date = new Date(time);
  const angle = heliocentricLongitude(planet, date) - heliocentricLongitude('earth', date);
  return ((angle + 540) % 360) - 180;
};

const alignmentsOf = (planet: string, from: number, count: number): Alignment[] => {
  const isInner = INNER.includes(planet);
  // The faster of the two catches up: the Earth with an outer planet, an inner planet with it.
  const isPassed = (time: number): boolean => lead(planet, time) >= 0 === isInner;
  const isNear = (time: number): boolean => Math.abs(lead(planet, time)) < 90;
  const alignments: Alignment[] = [];
  for (let start = from; alignments.length < count; start += STEP_MS) {
    let [low, high] = [start, start + STEP_MS];
    if (isNear(low) && !isPassed(low) && isPassed(high)) {
      while (high - low > PRECISION_MS) {
        const middle = (low + high) / 2;
        [low, high] = isPassed(middle) ? [low, middle] : [middle, high];
      }
      alignments.push({ planet, time: new Date(high), isInner });
    }
  }
  return alignments;
};

/** The next alignments of all planets with the Earth, the first one first. */
export const nextAlignments = (from: Date, count: number): Alignment[] =>
  [...INNER, ...OUTER]
    .flatMap((planet) => alignmentsOf(planet, from.getTime(), count))
    .sort((a, b) => a.time.getTime() - b.time.getTime())
    .slice(0, count);
