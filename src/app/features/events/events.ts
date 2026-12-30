import { Component } from '@angular/core';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCard } from '@angular/material/card';
import { nextAlignments } from '../../core/utils/alignments';
import { titleCase } from '../../core/utils/planet-names';
import { TexturePipe } from '../../shared/pipes/texture-pipe';

const EVENT_COUNT = 12;

/** Too faint for the naked eye, or nearly so. */
const FAINT = ['uranus', 'neptune'];

/** An event stays in the list on its own day. */
const startOfDay = (): Date => new Date(new Date().setUTCHours(0, 0, 0, 0));

const describe = (planet: string, isInner: boolean): string => {
  const name = titleCase(planet);
  if (isInner) {
    return `${name} passes between the Earth and the Sun, mostly a little above or below it. It is lost in the light of the Sun, and moves from the evening sky to the morning sky.`;
  }
  return FAINT.includes(planet)
    ? `The Earth passes between the Sun and ${name}. ${name} is up all night and at its brightest, but takes binoculars or a telescope to see.`
    : `The Earth passes between the Sun and ${name}. ${name} is up all night, and about as bright as it gets this time around.`;
};

/** When the planets line up with the Earth, from today on. */
@Component({
  selector: 'app-events',
  imports: [DatePipe, MatCard, RouterLink, TexturePipe, TitleCasePipe],
  templateUrl: './events.html',
  styleUrl: './events.scss',
})
export class Events {
  protected readonly events = nextAlignments(startOfDay(), EVENT_COUNT).map(
    ({ planet, time, isInner }) => ({
      planet,
      time,
      day: time.toISOString().slice(0, 10),
      kind: isInner ? 'between the Earth and the Sun' : 'opposite the Sun',
      text: describe(planet, isInner),
    }),
  );
}
