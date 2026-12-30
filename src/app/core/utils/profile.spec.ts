import { formatDuration, moonProfile, planetProfile } from './profile';

describe('profile', () => {
  it.each([
    [9.93, '9.9 hours'],
    [47.9, '47.9 hours'],
    [48, '2 days'],
    [5832.5, '243.02 days'],
    [365.25 * 24, '365.25 days'],
    [686.98 * 24, '686.98 days'],
    [60_189 * 24, '164.8 years'],
  ])('writes %d hours as %s', (hours, text) => {
    expect(formatDuration(hours)).toBe(text);
  });

  it('lists what is known about a planet, zero included', () => {
    expect(
      planetProfile({ name: 'venus', diameterKm: 12_104, moonCount: 0, axialTiltDeg: 177.4 }),
    ).toEqual([
      { label: 'Diameter', value: '12,104 km' },
      { label: 'Known moons', value: '0' },
      { label: 'Axis inclination', value: '177.4°' },
    ]);
    expect(planetProfile({ name: 'sun', surfaceTemperatureC: 5500 })).toEqual([
      { label: 'Surface temperature', value: '5,500 °C' },
    ]);
  });

  it('describes a moon in relation to its planet', () => {
    const moon = {
      name: 'phobos',
      diameterKm: 22.2,
      rotationHours: 7.66,
      distanceKm: 9380,
      orbitDays: 0.319,
      inclinationDeg: 1.1,
      pos: { top: 0, left: 0, scale: 1 },
    };
    expect(moonProfile(moon)).toEqual([
      { label: 'Diameter', value: '22.2 km' },
      { label: 'Rotation period', value: '7.7 hours' },
      { label: 'Distance from planet', value: '9,380 km' },
      { label: 'Orbit period', value: '7.7 hours' },
      { label: 'Orbit inclination', value: '1.1°' },
    ]);
  });
});
