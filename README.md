# Solar System

An interactive 3D model of our solar system, built with Angular. Fly through the galaxy, open a planet to read about it and its moons, or compare up to three planets side by side. Let time pass and see where the planets are on any day from 1600 to 3000, look up the next alignments, follow the space missions, scroll through a true-to-scale solar system, find out how long the trip takes and what you would weigh there, and test what you know in a quiz.

## Getting started

You need Node.js 24.15 or a newer 24.x. Node.js 22.22.3 or a newer 22.x, and 26 or newer, work too.

```sh
npm install
npm start
```

The app runs at <http://localhost:4200>.

## Commands

| Command                 | What it does                                           |
| ----------------------- | ------------------------------------------------------ |
| `npm start`             | Starts the development server                          |
| `npm run build`         | Builds the app for production into `dist/browser`      |
| `npm test`              | Runs the unit tests                                    |
| `npm run test:watch`    | Repeats the unit tests on every change                 |
| `npm run test:coverage` | Runs the unit tests and checks the coverage thresholds |
| `npm run e2e`           | Builds the app and runs the browser tests on it        |
| `npm run lint`          | Checks TypeScript and templates                        |
| `npm run typecheck`     | Checks the types of the tests and configuration files  |
| `npm run format`        | Formats all files                                      |
| `npm run ci`            | Runs all of the checks above, except the browser tests |

Before the first `npm run e2e`, install the browser with `npx playwright install chromium`.

## Keyboard shortcuts

| Key                            | Action                             |
| ------------------------------ | ---------------------------------- |
| <kbd>Ctrl</kbd> + <kbd>K</kbd> | Search planets and moons           |
| <kbd>←</kbd> <kbd>→</kbd>      | Previous or next planet            |
| <kbd>F</kbd>                   | Toggle fullscreen                  |
| <kbd>Esc</kbd>                 | Close a dialog or go to the galaxy |
| <kbd>?</kbd>                   | Show the shortcuts                 |

In browsers with speech recognition, the microphone button turns on voice commands such as "Mars", "galaxy" or "introduction". It is off until you press it.

## Project structure

```
e2e/                 browser tests
src/
  app/
    core/            services and helpers without a user interface
    features/        one folder per page
    shared/          components, directives and pipes used by several pages
  assets/
    data/            solar-system.json: all figures and texts
    img/             textures of the planets and moons
  styles/            design tokens, shared components and mixins
```

- **Colours, type sizes and spacing** are custom properties in `src/styles/_tokens.scss`, with a dark and a light theme.
- **Buttons, fields, chips, tabs, cards and dialogs** come from [Angular Material](https://material.angular.dev). `src/styles/_material.scss` gives them the look of this app: the colours and sizes of the tokens, outlined buttons, and a filled one for what is selected.
- **Icons** are [Material Symbols](https://fonts.google.com/icons) by Google (Apache License 2.0), stored in `src/app/core/icons`. A new one needs its SVG file there (rounded, weight 400) and a line in `icons.ts`.
- **Figures** are stored as plain numbers in `src/assets/data/solar-system.json`. `src/app/core/utils/profile.ts` adds the units.
- **The pages behind “Discover”** are listed in `src/app/core/utils/pages.ts`. The missions are in `src/app/features/missions/mission-list.ts`.
- **The positions of the planets** are calculated in `src/app/core/utils/orbits.ts`, from the orbits that NASA's Jet Propulsion Laboratory publishes.
- **A new planet** needs an entry in `solar-system.json`, a place among the `companions` of the Sun there, its name in `planet-names.ts`, two textures and an orbit in `src/app/features/galaxy/_scene.scss`. The unit tests report whatever is missing.

## Hosting

The app is at <https://georgestamati.github.io/solarsystem/>. When all checks have passed on `master`, the workflow in `.github/workflows/ci.yml` publishes it there on GitHub Pages, with `npm run build:pages`: the path `/solarsystem/` has to be known to the build. One of the browser tests opens the app at such an address.

The build writes every page as finished HTML, `/mars` as `mars/index.html` for example, so any server for static files will do. It has to answer unknown paths with `index.csr.html`, an empty page in which the app then explains that the page does not exist, preferably with the status 404.

The production build includes a service worker: after the first visit the app also works offline. Only the large maps are stored as they are viewed; until then the planet pages show the small ones. A new version is downloaded in the background; the app then offers to load it. A Content Security Policy in `index.html` allows only files from the same server.
