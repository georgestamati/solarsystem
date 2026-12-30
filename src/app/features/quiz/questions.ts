import { type Planet } from '../../core/services/planet-data.service';
import { titleCase } from '../../core/utils/planet-names';
import { formatDuration } from '../../core/utils/profile';

export interface Option {
  name: string;
  /** The figure that decides, shown once the question has been answered. */
  detail?: string;
}

export interface Question {
  text: string;
  options: Option[];
  /** Name of the right option. */
  answer: string;
}

/** A number from 0 up to 1, such as those of Math.random. */
export type Random = () => number;

const OPTION_COUNT = 4;
const MOON_QUESTIONS = 4;

const format = (value: number): string => value.toLocaleString('en-US');

/** The planet with the highest value is the answer. */
const COMPARISONS: Array<{
  text: string;
  value: (planet: Planet) => number;
  detail: (planet: Planet) => string;
}> = [
  {
    text: 'Which of these planets is the largest?',
    value: ({ diameterKm }) => diameterKm,
    detail: ({ diameterKm }) => `${format(diameterKm)} km wide`,
  },
  {
    text: 'Which of these planets is the closest to the Sun?',
    value: ({ distanceKm }) => -distanceKm,
    detail: ({ distanceKm }) => `${format(distanceKm / 1_000_000)} million km`,
  },
  {
    text: 'Which of these planets has the longest year?',
    value: ({ orbitDays }) => orbitDays,
    detail: ({ orbitDays }) => formatDuration(orbitDays * 24),
  },
  {
    text: 'Which of these planets turns the fastest on its axis?',
    value: ({ rotationHours }) => -rotationHours,
    detail: ({ rotationHours }) => `one turn in ${formatDuration(rotationHours)}`,
  },
  {
    text: 'Which of these planets has the most known moons?',
    value: ({ moonCount }) => moonCount,
    detail: ({ moonCount }) => `${moonCount} ${moonCount === 1 ? 'moon' : 'moons'}`,
  },
  {
    text: 'On which of these planets would you weigh the most?',
    value: ({ gravity }) => gravity,
    detail: ({ gravity }) => `${gravity} m/s²`,
  },
];

const shuffle = <T>(items: readonly T[], random: Random): T[] =>
  items
    .map((item) => ({ item, order: random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);

/** Ten questions with one right answer each, in a different mix every time. */
export const createQuiz = (
  planets: readonly Planet[],
  random: Random = Math.random,
): Question[] => {
  const comparisons = COMPARISONS.map(({ text, value, detail }): Question | undefined => {
    // Options with equal values would leave more than one right answer.
    const options = shuffle(planets, random)
      .filter((planet, i, all) => all.findIndex((p) => value(p) === value(planet)) === i)
      .slice(0, OPTION_COUNT);
    const [best] = [...options].sort((a, b) => value(b) - value(a));
    return (
      best && {
        text,
        options: options.map((planet) => ({ name: planet.name, detail: detail(planet) })),
        answer: best.name,
      }
    );
  }).filter((question) => question !== undefined);

  const moons = planets.flatMap((planet) =>
    // "The Moon" gives itself away.
    planet.name === 'earth' ? [] : (planet.moons ?? []).map(({ name }) => ({ name, planet })),
  );
  const moonQuestions = shuffle(moons, random)
    .slice(0, MOON_QUESTIONS)
    .map(({ name, planet }): Question => {
      const others = shuffle(planets, random).filter((other) => other !== planet);
      const options = [planet, ...others.slice(0, OPTION_COUNT - 1)];
      return {
        text: `Which planet does the moon ${titleCase(name)} orbit?`,
        options: shuffle(options, random).map((option) => ({ name: option.name })),
        answer: planet.name,
      };
    });

  return shuffle([...comparisons, ...moonQuestions], random);
};
