import { Pipe, type PipeTransform } from '@angular/core';
import { cssUrl, planetTexture } from '../../core/utils/textures';

/** `planet.name | texture` gives the CSS `background-image` value of that planet's map. */
@Pipe({ name: 'texture' })
export class TexturePipe implements PipeTransform {
  transform(planet: string, quality: 'sd' | 'hd' = 'sd'): string {
    return cssUrl(planetTexture(planet, quality));
  }
}
