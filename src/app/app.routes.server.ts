import { PrerenderFallback, RenderMode, type ServerRoute } from '@angular/ssr';
import { PLANET_NAMES } from './core/utils/planet-names';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'galaxy', renderMode: RenderMode.Prerender },
  { path: 'discover', renderMode: RenderMode.Prerender },
  { path: 'events', renderMode: RenderMode.Prerender },
  { path: 'missions', renderMode: RenderMode.Prerender },
  { path: 'distances', renderMode: RenderMode.Prerender },
  { path: 'travel', renderMode: RenderMode.Prerender },
  { path: 'compare', renderMode: RenderMode.Prerender },
  { path: 'you', renderMode: RenderMode.Prerender },
  { path: 'quiz', renderMode: RenderMode.Prerender },
  {
    path: ':planetName',
    renderMode: RenderMode.Prerender,
    fallback: PrerenderFallback.Client,
    getPrerenderParams: () => Promise.resolve(PLANET_NAMES.map((planetName) => ({ planetName }))),
  },
  { path: '**', renderMode: RenderMode.Client },
];
