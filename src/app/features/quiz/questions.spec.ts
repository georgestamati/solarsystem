import planetsData from '../../../assets/data/solar-system.json';
import { isStar, type Planet, type SolarSystem } from '../../core/services/planet-data.service';
import { createQuiz } from './questions';

const { planets: bodies }: SolarSystem = planetsData;
const planets = bodies.filter((body): body is Planet => !isStar(body));

/** Numbers that only look random, so that a failure can be repeated. */
const seeded = (seed: number) => () => {
  seed = (seed * 16_807) % 2_147_483_647;
  return seed / 2_147_483_647;
};
const quizzes = Array.from({ length: 100 }, (_, i) => createQuiz(planets, seeded(i + 1)));
const questions = quizzes.flat();

describe('createQuiz', () => {
  it('asks ten different questions, each with four options and the answer among them', () => {
    for (const quiz of quizzes) {
      expect(new Set(quiz.map(({ text }) => text)).size).toBe(10);
    }
    for (const { options, answer } of questions) {
      const names = options.map(({ name }) => name);
      expect(new Set(names).size).toBe(4);
      expect(names).toContain(answer);
    }
  });

  const planet = (name: string) => planets.find((p) => p.name === name)!;
  it.each<[string, (planet: Planet) => number]>([
    ['is the largest', (p) => p.diameterKm],
    ['closest to the Sun', (p) => -p.distanceKm],
    ['longest year', (p) => p.orbitDays],
    ['turns the fastest', (p) => -p.rotationHours],
    ['most known moons', (p) => p.moonCount],
    ['weigh the most', (p) => p.gravity],
  ])('has a single right answer to "%s"', (text, value) => {
    const asked = questions.filter((question) => question.text.includes(text));
    expect(asked).toHaveLength(quizzes.length);
    for (const { options, answer } of asked) {
      const others = options.filter(({ name }) => name !== answer);
      expect(others.every(({ name }) => value(planet(name)) < value(planet(answer)))).toBe(true);
      expect(options.every(({ detail }) => detail)).toBe(true);
    }
  });

  it('knows the planet of each moon', () => {
    const asked = questions.filter(({ text }) => text.includes('the moon'));
    expect(asked).toHaveLength(4 * quizzes.length);
    for (const { text, answer } of asked) {
      const moon = /the moon (\w+) orbit/.exec(text)![1]!.toLowerCase();
      expect(planet(answer).moons?.map(({ name }) => name)).toContain(moon);
    }
  });

  it('gives no two quizzes alike, and puts the answer anywhere', () => {
    expect(new Set(quizzes.map((quiz) => JSON.stringify(quiz))).size).toBe(quizzes.length);
    const places = questions.map(({ options, answer }) =>
      options.findIndex(({ name }) => name === answer),
    );
    for (const place of [0, 1, 2, 3]) {
      expect(places.filter((p) => p === place).length).toBeGreaterThan(questions.length / 8);
    }
  });

  it('has nothing to ask without planets', () => {
    expect(createQuiz([])).toEqual([]);
  });
});
