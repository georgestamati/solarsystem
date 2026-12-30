import { moonProfile } from '../utils/profile';
import { type SolarSystem } from './planet-data.service';
import planetsData from '../../../assets/data/solar-system.json';

describe('solar-system.json', () => {
  // The assignment also checks the file against the types the app uses.
  const { planets }: SolarSystem = planetsData;
  const orbiting = planets.filter(({ name }) => name !== 'sun');

  it.each(planets)('has all the texts of $name', ({ introduction, description, facts }) => {
    expect(introduction?.length).toBeGreaterThan(0);
    expect(description?.length).toBeGreaterThan(0);
    expect(facts?.length).toBeGreaterThan(0);
  });

  it.each(orbiting)('has all the figures of $name', (planet) => {
    expect(planet).toEqual(
      expect.objectContaining({
        diameterKm: expect.any(Number) as number,
        rotationHours: expect.any(Number) as number,
        distanceKm: expect.any(Number) as number,
        orbitDays: expect.any(Number) as number,
        moonCount: expect.any(Number) as number,
        axialTiltDeg: expect.any(Number) as number,
        inclinationDeg: expect.any(Number) as number,
      }),
    );
    expect(planet.moonCount).toBeGreaterThanOrEqual(planet.moons?.length ?? 0);
  });

  it.each(planets.flatMap(({ moons = [] }) => moons))(
    'shows that $name always turns the same side to its planet',
    (moon) => {
      const valueOf = (label: string) =>
        moonProfile(moon).find((entry) => entry.label === label)?.value;
      expect(valueOf('Rotation period')).toBe(valueOf('Orbit period'));
    },
  );

  it('lists the planets outwards from the Sun', () => {
    const distances = orbiting.map(({ distanceKm }) => distanceKm ?? 0);
    expect(distances).toEqual([...distances].sort((a, b) => a - b));
  });

  it('shows all the planets around the Sun', () => {
    expect(planets[0]?.companions?.map(({ name }) => name)).toEqual(
      orbiting.map(({ name }) => name),
    );
  });
});
