import { type CanMatchFn, type ResolveFn, type Routes } from '@angular/router';
import { PLANET_NAMES, titleCase } from './core/utils/planet-names';

const isPlanet: CanMatchFn = (_route, [segment]) => PLANET_NAMES.includes(segment?.path ?? '');

const planetTitle: ResolveFn<string> = (route) =>
  `${titleCase(route.paramMap.get('planetName') ?? '')} – Solar System`;

const planetDescription: ResolveFn<string> = (route) =>
  `${titleCase(route.paramMap.get('planetName') ?? '')} in 3D: figures, facts and images.`;

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Solar System',
    data: {
      description: 'Explore the planets and moons of our solar system in an interactive 3D model.',
    },
    loadComponent: () => import('./features/welcome/welcome').then((m) => m.Welcome),
  },
  {
    path: 'galaxy',
    title: 'Galaxy – Solar System',
    data: { description: 'Watch the planets orbit the Sun in 3D, where they are on any day.' },
    loadComponent: () => import('./features/galaxy/galaxy').then((m) => m.Galaxy),
  },
  {
    path: 'discover',
    title: 'Discover – Solar System',
    data: { description: 'Events, missions, distances and more to explore in the solar system.' },
    loadComponent: () => import('./features/discover/discover').then((m) => m.Discover),
  },
  {
    path: 'events',
    title: 'Events – Solar System',
    data: { description: 'When the planets line up with the Earth and the Sun, from today on.' },
    loadComponent: () => import('./features/events/events').then((m) => m.Events),
  },
  {
    path: 'missions',
    title: 'Space missions – Solar System',
    data: { description: 'The spacecraft that went to the Sun, the planets and their moons.' },
    loadComponent: () => import('./features/missions/missions').then((m) => m.Missions),
  },
  {
    path: 'distances',
    title: 'Distances – Solar System',
    data: { description: 'Scroll through the solar system from the Sun to Neptune, to scale.' },
    loadComponent: () => import('./features/distances/distances').then((m) => m.Distances),
  },
  {
    path: 'travel',
    title: 'Travel time – Solar System',
    data: {
      description:
        'How long it takes to reach the planets by car, by plane or at the speed of light.',
    },
    loadComponent: () => import('./features/travel/travel').then((m) => m.Travel),
  },
  {
    path: 'compare',
    title: 'Compare planets – Solar System',
    data: {
      description: 'Compare the size, orbit and rotation of up to three planets side by side.',
    },
    loadComponent: () =>
      import('./features/planet-compare/planet-compare').then((m) => m.PlanetCompare),
  },
  {
    path: 'you',
    title: 'You in space – Solar System',
    data: { description: 'Find out your weight and your age on the other planets.' },
    loadComponent: () => import('./features/you/you').then((m) => m.You),
  },
  {
    path: 'quiz',
    title: 'Quiz – Solar System',
    data: { description: 'Ten questions about the planets and their moons.' },
    loadComponent: () => import('./features/quiz/quiz').then((m) => m.Quiz),
  },
  {
    path: ':planetName',
    title: planetTitle,
    resolve: { description: planetDescription },
    canMatch: [isPlanet],
    loadComponent: () =>
      import('./features/planet-detail/planet-detail').then((m) => m.PlanetDetail),
  },
  {
    path: '**',
    title: 'Page not found – Solar System',
    data: { description: 'This page does not exist.', noIndex: true },
    loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound),
  },
];
