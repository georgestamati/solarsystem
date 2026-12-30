import { existsSync } from 'node:fs';
import { join } from 'node:path';
import planetsData from '../../../assets/data/planets.json';
import { cssUrl, moonTexture, planetTexture } from './textures';

const assetExists = (path: string) => existsSync(join(process.cwd(), 'src/assets', path));

describe('textures', () => {
  it('wraps a path in url()', () => {
    expect(cssUrl('img/planets/sun.jpg')).toBe('url("img/planets/sun.jpg")');
  });

  it.each(planetsData.records.map((planet) => planet.name))('has both maps of %s', (name) => {
    expect(assetExists(planetTexture(name))).toBe(true);
    expect(assetExists(planetTexture(name, 'hd'))).toBe(true);
  });

  const moons = planetsData.records
    .filter((planet) => planet.name !== 'sun')
    .flatMap((planet) => (planet.moons ?? []).map((moon) => [planet.name, moon.name] as const));

  it.each(moons)('has the map of %s / %s', (planet, moon) => {
    expect(assetExists(moonTexture(planet, moon))).toBe(true);
  });
});
