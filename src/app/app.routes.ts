import { type CanMatchFn, type ResolveFn, type Routes } from '@angular/router';
import { PLANET_NAMES, titleCase } from './core/utils/planet-names';

const isPlanet: CanMatchFn = (_route, [segment]) => PLANET_NAMES.includes(segment?.path ?? '');

const planetTitle: ResolveFn<string> = (route) =>
  `${titleCase(route.paramMap.get('planetName') ?? '')} – Solar System`;

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Solar System',
    loadComponent: () =>
      import('./features/welcome/welcome.component').then((m) => m.WelcomeComponent),
  },
  {
    path: 'galaxy',
    title: 'Galaxy – Solar System',
    loadComponent: () =>
      import('./features/galaxy/galaxy.component').then((m) => m.GalaxyComponent),
  },
  {
    path: 'compare',
    title: 'Compare planets – Solar System',
    loadComponent: () =>
      import('./features/planet-compare/planet-compare.component').then(
        (m) => m.PlanetCompareComponent,
      ),
  },
  {
    path: ':planetName',
    title: planetTitle,
    canMatch: [isPlanet],
    loadComponent: () =>
      import('./features/planet-detail/planet-detail.component').then(
        (m) => m.PlanetDetailComponent,
      ),
  },
  {
    path: '**',
    title: 'Page not found – Solar System',
    loadComponent: () =>
      import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];
