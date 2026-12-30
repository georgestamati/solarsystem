import planetsData from '../../../assets/data/solar-system.json';
import { heliocentricLongitude, moonLongitude } from './orbits';

describe('heliocentricLongitude', () => {
  /** Angle between two planets as seen from the Sun, from 0 to 180. */
  const angleBetween = (a: string, b: string, date: string) => {
    const time = new Date(date);
    const angle = Math.abs(heliocentricLongitude(a, time) - heliocentricLongitude(b, time));
    return Math.min(angle, 360 - angle);
  };

  // Seen from the Sun, both planets are in the same direction on these days.
  it.each([
    ['mars', 'opposition', '2020-10-13T23:00Z'],
    ['mars', 'opposition', '2022-12-08T05:00Z'],
    ['jupiter', 'opposition', '2023-11-03T05:00Z'],
    ['saturn', 'opposition', '2024-09-08T05:00Z'],
    ['uranus', 'opposition', '2023-11-13T17:00Z'],
    ['neptune', 'opposition', '2024-09-21T00:00Z'],
    ['mercury', 'transit', '2019-11-11T15:20Z'],
    ['venus', 'transit', '2012-06-06T01:30Z'],
    ['venus', 'transit', '1882-12-06T17:00Z'],
    ['venus', 'transit', '1639-12-04T18:30Z'],
    ['venus', 'transit', '2117-12-11T02:50Z'],
  ])('lines %s up with Earth at its %s of %s', (planet, _event, date) => {
    expect(angleBetween(planet, 'earth', date)).toBeLessThan(0.5);
  });

  it('has the Earth where it is at the equinoxes', () => {
    // The Sun is then at 0° and 180°, seen from Earth.
    expect(heliocentricLongitude('earth', new Date('2000-03-20T07:35Z'))).toBeCloseTo(180, 0);
    expect(heliocentricLongitude('earth', new Date('2000-09-22T17:28Z')) % 360).toBeCloseTo(0, 0);
  });

  it.each(planetsData.planets.filter(({ name }) => name !== 'sun'))(
    'brings $name back after one orbit',
    ({ name, orbitDays = 0 }) => {
      const start = new Date('2000-01-01T12:00Z');
      const end = new Date(start.getTime() + orbitDays * 86_400_000);
      const difference = heliocentricLongitude(name, end) - heliocentricLongitude(name, start);
      expect(Math.abs(Math.sin((difference * Math.PI) / 360))).toBeLessThan(0.01);
      expect(heliocentricLongitude(name, end)).not.toBe(0);
    },
  );

  it('has the Moon in front of the Sun at an eclipse', () => {
    for (const date of ['1999-08-11T11:03Z', '2024-04-08T18:17Z', '2027-08-02T10:07Z']) {
      const time = new Date(date);
      // Seen from the Earth, the Sun is where the Earth is not as seen from the Sun.
      const angle = moonLongitude(time) - heliocentricLongitude('earth', time);
      expect(Math.cos(((angle - 180) * Math.PI) / 180)).toBeGreaterThan(0.99);
    }
  });

  it('leaves the Sun in the middle', () => {
    expect(heliocentricLongitude('sun', new Date())).toBe(0);
  });
});
