export interface Mission {
  name: string;
  agency: string;
  launched: number;
  /** What it went to, in the order of its visits. A moon counts as its planet. */
  visits: Array<{ body: string; year: number }>;
  text: string;
}

/** A selection, in the order of launch. */
export const MISSIONS: readonly Mission[] = [
  {
    name: 'Mariner 2',
    agency: 'NASA',
    launched: 1962,
    visits: [{ body: 'venus', year: 1962 }],
    text: 'The first spacecraft to succeed in flying past another planet. It found that Venus is extremely hot.',
  },
  {
    name: 'Mariner 4',
    agency: 'NASA',
    launched: 1964,
    visits: [{ body: 'mars', year: 1965 }],
    text: 'Took the first pictures of Mars from close up. They showed craters instead of the canals that some had hoped for.',
  },
  {
    name: 'Apollo 11',
    agency: 'NASA',
    launched: 1969,
    visits: [{ body: 'earth', year: 1969 }],
    text: 'Took the first people to the surface of the Moon, Neil Armstrong and Buzz Aldrin, and brought them back.',
  },
  {
    name: 'Venera 7',
    agency: 'Soviet Union',
    launched: 1970,
    visits: [{ body: 'venus', year: 1970 }],
    text: 'The first spacecraft to land on another planet and to send data from there, for less than an hour.',
  },
  {
    name: 'Pioneer 10',
    agency: 'NASA',
    launched: 1972,
    visits: [{ body: 'jupiter', year: 1973 }],
    text: 'The first spacecraft to cross the asteroid belt and to fly past Jupiter.',
  },
  {
    name: 'Pioneer 11',
    agency: 'NASA',
    launched: 1973,
    visits: [
      { body: 'jupiter', year: 1974 },
      { body: 'saturn', year: 1979 },
    ],
    text: 'Followed its sister to Jupiter, and became the first spacecraft to visit Saturn.',
  },
  {
    name: 'Mariner 10',
    agency: 'NASA',
    launched: 1973,
    visits: [
      { body: 'venus', year: 1974 },
      { body: 'mercury', year: 1974 },
    ],
    text: 'The first spacecraft at Mercury. It was also the first to use the gravity of one planet to get to another.',
  },
  {
    name: 'Viking 1',
    agency: 'NASA',
    launched: 1975,
    visits: [{ body: 'mars', year: 1976 }],
    text: 'Sent the first clear pictures from the surface of Mars, and searched its soil for life.',
  },
  {
    name: 'Voyager 2',
    agency: 'NASA',
    launched: 1977,
    visits: [
      { body: 'jupiter', year: 1979 },
      { body: 'saturn', year: 1981 },
      { body: 'uranus', year: 1986 },
      { body: 'neptune', year: 1989 },
    ],
    text: 'Visited all four giant planets. No other spacecraft has been to Uranus or Neptune.',
  },
  {
    name: 'Voyager 1',
    agency: 'NASA',
    launched: 1977,
    visits: [
      { body: 'jupiter', year: 1979 },
      { body: 'saturn', year: 1980 },
    ],
    text: 'Discovered active volcanoes on the moon Io. In 2012 it was the first spacecraft to reach the space between the stars.',
  },
  {
    name: 'Magellan',
    agency: 'NASA',
    launched: 1989,
    visits: [{ body: 'venus', year: 1990 }],
    text: 'Looked through the clouds of Venus with radar, and mapped nearly all of its surface.',
  },
  {
    name: 'Galileo',
    agency: 'NASA',
    launched: 1989,
    visits: [
      { body: 'venus', year: 1990 },
      { body: 'jupiter', year: 1995 },
    ],
    text: 'The first spacecraft in orbit around Jupiter. It dropped a probe into the clouds, and found signs of an ocean below the ice of Europa.',
  },
  {
    name: 'SOHO',
    agency: 'ESA and NASA',
    launched: 1995,
    visits: [{ body: 'sun', year: 1996 }],
    text: 'Watches the Sun without a night in between, from a place between it and the Earth. It has also discovered thousands of comets.',
  },
  {
    name: 'Cassini–Huygens',
    agency: 'NASA, ESA and ASI',
    launched: 1997,
    visits: [
      { body: 'venus', year: 1998 },
      { body: 'jupiter', year: 2000 },
      { body: 'saturn', year: 2004 },
    ],
    text: 'Explored Saturn for 13 years. The probe Huygens landed on the moon Titan in 2005, farther away than any other landing.',
  },
  {
    name: 'MESSENGER',
    agency: 'NASA',
    launched: 2004,
    visits: [
      { body: 'venus', year: 2006 },
      { body: 'mercury', year: 2008 },
    ],
    text: 'The first spacecraft in orbit around Mercury, from 2011 to 2015. It found ice in craters that the Sun never reaches.',
  },
  {
    name: 'New Horizons',
    agency: 'NASA',
    launched: 2006,
    visits: [{ body: 'jupiter', year: 2007 }],
    text: 'Swung past Jupiter on its way to the dwarf planet Pluto, which it was the first to visit, in 2015.',
  },
  {
    name: 'Juno',
    agency: 'NASA',
    launched: 2011,
    visits: [{ body: 'jupiter', year: 2016 }],
    text: 'Flies over the poles of Jupiter, to find out what lies below the clouds.',
  },
  {
    name: 'Curiosity',
    agency: 'NASA',
    launched: 2011,
    visits: [{ body: 'mars', year: 2012 }],
    text: 'A rover the size of a car. It found that Mars once had lakes in which small organisms could have lived.',
  },
  {
    name: 'Parker Solar Probe',
    agency: 'NASA',
    launched: 2018,
    visits: [
      { body: 'venus', year: 2018 },
      { body: 'sun', year: 2018 },
    ],
    text: 'The fastest thing that people have built. In 2024 it came within about 6 million km of the surface of the Sun, closer than anything before.',
  },
  {
    name: 'BepiColombo',
    agency: 'ESA and JAXA',
    launched: 2018,
    visits: [
      { body: 'venus', year: 2020 },
      { body: 'mercury', year: 2021 },
    ],
    text: 'Two spacecraft that travelled together. After six flybys of Mercury, they entered orbit around it in November 2026.',
  },
  {
    name: 'Chang’e 4',
    agency: 'CNSA',
    launched: 2018,
    visits: [{ body: 'earth', year: 2019 }],
    text: 'Made the first landing on the far side of the Moon, which never faces the Earth.',
  },
  {
    name: 'Perseverance',
    agency: 'NASA',
    launched: 2020,
    visits: [{ body: 'mars', year: 2021 }],
    text: 'A rover that collects samples of rock. It brought along Ingenuity, the first helicopter to fly on another planet.',
  },
  {
    name: 'Juice',
    agency: 'ESA',
    launched: 2023,
    visits: [
      { body: 'venus', year: 2025 },
      { body: 'jupiter', year: 2031 },
    ],
    text: 'On its way to Jupiter’s large icy moons. Around one of them, Ganymede, it is meant to go into orbit, a first in the outer solar system.',
  },
  {
    name: 'Europa Clipper',
    agency: 'NASA',
    launched: 2024,
    visits: [
      { body: 'mars', year: 2025 },
      { body: 'jupiter', year: 2030 },
    ],
    text: 'On its way to fly past the moon Europa dozens of times, and to find out whether something could live in the ocean below its ice.',
  },
];
