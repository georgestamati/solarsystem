import { aBody } from '../../../testing/planets';
import { formatDuration, moonProfile, planetProfile } from './profile';

describe('profile', () => {
  it.each([
    [0, '0 seconds'],
    [1.01 / 3600, '1 second'],
    [119 / 3600, '119 seconds'],
    [2 / 60, '2 minutes'],
    [1.99, '119.4 minutes'],
    [2, '2 hours'],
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

  it('describes a planet, also where a figure is zero', () => {
    const venus = aBody({
      name: 'venus',
      diameterKm: 12_104,
      rotationHours: 5832.5,
      distanceKm: 108_200_000,
      orbitDays: 224.7,
      moonCount: 0,
      axialTiltDeg: 177.4,
      inclinationDeg: 3.4,
      gravity: 8.9,
    });
    expect(planetProfile(venus)).toEqual([
      { label: 'Diameter', value: '12,104 km' },
      { label: 'Rotation period', value: '243.02 days' },
      { label: 'Distance from the Sun', value: '108,200,000 km' },
      { label: 'Orbit period', value: '224.7 days' },
      { label: 'Gravity', value: '8.9 m/s²' },
      { label: 'Known moons', value: '0' },
      { label: 'Axial tilt', value: '177.4°' },
      { label: 'Orbit inclination', value: '3.4°' },
    ]);
  });

  it('describes a star, which has temperatures and no orbit', () => {
    const sun = aBody({
      name: 'sun',
      diameterKm: 1_391_400,
      rotationHours: 609.12,
      coreTemperatureC: 15_000_000,
      surfaceTemperatureC: 5500,
      companions: [],
    });
    expect(planetProfile(sun)).toEqual([
      { label: 'Diameter', value: '1,391,400 km' },
      { label: 'Rotation period', value: '25.38 days' },
      { label: 'Core temperature', value: '15,000,000 °C' },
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
