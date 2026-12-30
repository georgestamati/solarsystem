import { Pipe, type PipeTransform } from '@angular/core';
import { cssUrl, planetTexture } from '../../core/utils/textures';

/**
 * `planet.name | texture` gives the CSS `background-image` value of that planet's map. Below
 * the HD map lies the small one, which is there first, and also without a network.
 */
@Pipe({ name: 'texture' })
export class TexturePipe implements PipeTransform {
  transform(planet: string, quality: 'sd' | 'hd' = 'sd'): string {
    const map = cssUrl(planetTexture(planet));
    return quality === 'hd' ? `${cssUrl(planetTexture(planet, 'hd'))}, ${map}` : map;
  }
}
