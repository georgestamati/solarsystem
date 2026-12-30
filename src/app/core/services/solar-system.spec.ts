import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import planetsData from '../../../assets/data/solar-system.json';
import { PLANET_NAMES } from '../utils/planet-names';
import { moonProfile } from '../utils/profile';
import { isStar, type Planet, type SolarSystem } from './planet-data.service';

describe('solar-system.json', () => {
  // The assignment also checks the file against the types the app uses.
  const { planets: bodies }: SolarSystem = planetsData;
  const stars = bodies.filter(isStar);
  const planets = bodies.filter((body): body is Planet => !isStar(body));
  const planetsWithMoons = planets.flatMap(({ name, diameterKm, moonCount, moons }) =>
    moons ? [{ name, diameterKm, moonCount, moons }] : [],
  );
  const moons = planetsWithMoons.flatMap((planet) => planet.moons);

  const expectBetween = (value: number, low: number, high: number) => {
    expect(value).toBeGreaterThanOrEqual(low);
    expect(value).toBeLessThanOrEqual(high);
  };

  it('has the bodies that have a page, in the same order', () => {
    expect(bodies.map(({ name }) => name)).toEqual(PLANET_NAMES);
  });

  it.each(PLANET_NAMES)('has a place for %s in the galaxy', (name) => {
    const scene = readFileSync(join(process.cwd(), 'src/app/features/galaxy/_scene.scss'), 'utf8');
    expect(scene).toMatch(new RegExp(`^  ${name}: \\($`, 'm'));
  });

  it.each(bodies)('has all the texts of $name', ({ introduction, description, facts }) => {
    for (const texts of [introduction, description, facts]) {
      expect(texts.length).toBeGreaterThan(0);
      expect(texts.every((text) => text.trim().length > 0)).toBe(true);
    }
  });

  it('lists the planets outwards from the Sun', () => {
    const distances = planets.map(({ distanceKm }) => distanceKm);
    expect(distances).toEqual([...distances].sort((a, b) => a - b));
  });

  it('shows all the planets around the Sun', () => {
    expect(stars.map(({ companions }) => companions.map(({ name }) => name))).toEqual([
      planets.map(({ name }) => name),
    ]);
  });

  it.each(planets)('has plausible figures of $name', (planet) => {
    expectBetween(planet.diameterKm, 4_000, 150_000);
    expectBetween(planet.rotationHours, 9, 6_000);
    expectBetween(planet.axialTiltDeg, 0, 180);
    expectBetween(planet.gravity, 3, 25);
    expectBetween(planet.inclinationDeg, 0, 8);
    expect(planet.moonCount).toBeGreaterThanOrEqual(planet.moons?.length ?? 0);
  });

  // Kepler's third law: the square of the period grows with the cube of the distance.
  it.each(planets)('has an orbit of $name that obeys the laws of physics', (planet) => {
    const years = planet.orbitDays / 365.25;
    const astronomicalUnits = planet.distanceKm / 149_600_000;
    expectBetween(years ** 2 / astronomicalUnits ** 3, 0.98, 1.02);
  });

  it.each(planetsWithMoons)(
    'has orbits of the moons of $name that agree with each other',
    ({ moons }) => {
      const ratios = moons.map(({ orbitDays, distanceKm }) => orbitDays ** 2 / distanceKm ** 3);
      expectBetween(Math.max(...ratios) / Math.min(...ratios), 1, 1.03);
    },
  );

  it.each(planetsWithMoons)('has plausible figures of the moons of $name', (planet) => {
    for (const { diameterKm, distanceKm, inclinationDeg } of planet.moons) {
      expectBetween(diameterKm, 5, planet.diameterKm / 3);
      expect(distanceKm).toBeGreaterThan(planet.diameterKm / 2);
      expectBetween(inclinationDeg, 0, 180);
    }
  });

  it.each(moons)('shows that $name always turns the same side to its planet', (moon) => {
    const valueOf = (label: string) =>
      moonProfile(moon).find((entry) => entry.label === label)?.value;
    expect(valueOf('Rotation period')).toBe(valueOf('Orbit period'));
  });
});
