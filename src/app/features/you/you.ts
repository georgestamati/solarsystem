import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe, TitleCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { isStar, type Planet, PlanetDataService } from '../../core/services/planet-data.service';
import { parseDateValue, toDateValue } from '../../core/utils/dates';
import { TexturePipe } from '../../shared/pipes/texture-pipe';

const MIN_BIRTH_DATE = '1900-01-01';
const MAX_WEIGHT_KG = 500;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

interface Birthdays {
  age: number;
  nextBirthday: Date;
}

/** What someone would weigh and how old they would be on each planet. */
@Component({
  selector: 'app-you',
  imports: [DatePipe, DecimalPipe, RouterLink, TexturePipe, TitleCasePipe],
  templateUrl: './you.html',
  styleUrl: './you.scss',
})
export class You {
  private readonly data = inject(PlanetDataService);
  /** At noon in UTC, like all days here, whatever the time zone of the user. */
  private readonly today = new Date(`${toDateValue(new Date())}T12:00:00Z`);

  protected readonly minBirthDate = MIN_BIRTH_DATE;
  protected readonly maxBirthDate = toDateValue(new Date());
  protected readonly maxWeight = MAX_WEIGHT_KG;

  // An example, so that the page shows what it does. What the user enters is not stored.
  protected readonly weightText = signal('70');
  protected readonly birthDateText = signal('2000-01-01');

  protected readonly weight = computed(() => {
    const weight = Number(this.weightText());
    return weight > 0 && weight <= MAX_WEIGHT_KG ? weight : undefined;
  });
  protected readonly birthDate = computed(() =>
    parseDateValue(this.birthDateText(), MIN_BIRTH_DATE, this.maxBirthDate),
  );

  protected readonly results = computed(() => {
    const planets = this.data.planets().filter((body): body is Planet => !isStar(body));
    const earth = planets.find(({ name }) => name === 'earth');
    const weight = this.weight();
    const birthDate = this.birthDate();
    return planets.map(({ name, gravity, orbitDays }) => ({
      name,
      weight: weight && earth && (weight * gravity) / earth.gravity,
      ...(birthDate && this.birthdays(name, orbitDays, birthDate)),
    }));
  });

  protected valueOf(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  /** The age in years of a planet, and the day on which the next of these years is over. */
  private birthdays(name: string, orbitDays: number, birthDate: Date): Birthdays {
    const birthday = (age: number): Date => {
      const date = new Date(birthDate);
      if (name === 'earth') {
        // By the calendar, whose leap days would move the birthday by a day now and then.
        date.setUTCFullYear(date.getUTCFullYear() + age);
      } else {
        date.setTime(date.getTime() + age * orbitDays * MS_PER_DAY);
      }
      return date;
    };
    let years = Math.floor((this.today.getTime() - birthDate.getTime()) / MS_PER_DAY / orbitDays);
    // The calendar can differ from the average year by a day.
    if (birthday(years) > this.today) {
      years--;
    } else if (birthday(years + 1) <= this.today) {
      years++;
    }
    const [last, next] = [birthday(years).getTime(), birthday(years + 1)];
    const age = years + (this.today.getTime() - last) / (next.getTime() - last);
    // Rounded down, as nobody is 27 before their birthday.
    return { age: Math.floor(age * 10) / 10, nextBirthday: next };
  }
}
