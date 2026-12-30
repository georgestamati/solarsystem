/** The pages that the header leads to by way of "Discover". */
export const DISCOVER_PAGES = [
  {
    path: 'events',
    name: 'Events',
    text: 'When the planets line up with the Earth, and which ones are at their best.',
    planet: 'jupiter',
  },
  {
    path: 'missions',
    name: 'Missions',
    text: 'The spacecraft that explored the solar system, from the first flyby to those on their way.',
    planet: 'mars',
  },
  {
    path: 'distances',
    name: 'Distances',
    text: 'Scroll from the Sun to Neptune, and see how empty space is.',
    planet: 'neptune',
  },
  {
    path: 'travel',
    name: 'Travel time',
    text: 'How long it takes to get there by car, by plane or at the speed of light.',
    planet: 'venus',
  },
  {
    path: 'compare',
    name: 'Compare',
    text: 'Up to three planets side by side, with their sizes to scale.',
    planet: 'saturn',
  },
  {
    path: 'you',
    name: 'You in space',
    text: 'Your weight, your age and your next birthday on the other planets.',
    planet: 'earth',
  },
  {
    path: 'quiz',
    name: 'Quiz',
    text: 'Ten questions about the planets and their moons.',
    planet: 'uranus',
  },
] as const;
