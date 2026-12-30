import {
  afterNextRender,
  Component,
  computed,
  type ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DatePipe, DecimalPipe, TitleCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCard } from '@angular/material/card';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { isStar, type Planet, PlanetDataService } from '../../core/services/planet-data.service';
import { parseDateValue, toDateValue } from '../../core/utils/dates';
import { Invalid } from '../../shared/directives/invalid';
import { TexturePipe } from '../../shared/pipes/texture-pipe';

const MIN_BIRTH_DATE = '1900-01-01';
const MIN_WEIGHT_KG = 1;
const MAX_WEIGHT_KG = 500;

/** Shows what the page does until the user enters something, which is not stored. */
const EXAMPLE = { weight: '70', birthDate: '2000-01-01' };

const MS_PER_DAY = 24 * 60 * 60 * 1000;

interface Birthdays {
  age: number;
  nextBirthday: Date;
}

/** What someone would weigh and how old they would be on each planet. */
@Component({
  selector: 'app-you',
  imports: [
    DatePipe,
    DecimalPipe,
    Invalid,
    MatCard,
    MatError,
    MatFormField,
    MatInput,
    MatLabel,
    RouterLink,
    TexturePipe,
    TitleCasePipe,
  ],
  templateUrl: './you.html',
  styleUrl: './you.scss',
  host: {
    // The page can stay open for days.
    '(focusin)': 'updateToday()',
    '(document:visibilitychange)': 'updateToday()',
  },
})
export class You {
  private readonly data = inject(PlanetDataService);
  private readonly weightField = viewChild.required<ElementRef<HTMLInputElement>>('weightField');
  private readonly birthDateField =
    viewChild.required<ElementRef<HTMLInputElement>>('birthDateField');

  protected readonly example = EXAMPLE;
  protected readonly minWeight = MIN_WEIGHT_KG;
  protected readonly maxWeight = MAX_WEIGHT_KG;
  protected readonly minBirthDate = MIN_BIRTH_DATE;
  protected readonly maxBirthDate = signal(toDateValue(new Date()));

  /** At noon in UTC, like all days here, whatever the time zone of the user. */
  private readonly today = computed(() => new Date(`${this.maxBirthDate()}T12:00:00Z`));

  // Never written back to the fields: while a date is incomplete its value is empty, and
  // writing that would clear the parts that have been entered.
  private readonly weightText = signal(EXAMPLE.weight);
  private readonly birthDateText = signal(EXAMPLE.birthDate);

  protected readonly weight = computed(() => {
    const weight = Number(this.weightText());
    return weight >= MIN_WEIGHT_KG && weight <= MAX_WEIGHT_KG ? weight : undefined;
  });
  protected readonly birthDate = computed(() =>
    parseDateValue(this.birthDateText(), MIN_BIRTH_DATE, this.maxBirthDate()),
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

  constructor() {
    // The prerendered fields can be used before the app has started.
    afterNextRender({ earlyRead: () => this.readFields() });
  }

  protected readFields(): void {
    this.weightText.set(this.weightField().nativeElement.value);
    this.birthDateText.set(this.birthDateField().nativeElement.value);
  }

  protected updateToday(): void {
    this.maxBirthDate.set(toDateValue(new Date()));
  }

  /** The age in years of a planet, and the day on which the next of these years is over. */
  private birthdays(name: string, orbitDays: number, birthDate: Date): Birthdays {
    const today = this.today();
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
    let years = Math.floor((today.getTime() - birthDate.getTime()) / MS_PER_DAY / orbitDays);
    // The calendar can differ from the average year by a day.
    if (birthday(years) > today) {
      years--;
    } else if (birthday(years + 1) <= today) {
      years++;
    }
    const [last, next] = [birthday(years).getTime(), birthday(years + 1)];
    const age = years + (today.getTime() - last) / (next.getTime() - last);
    // Rounded down, as nobody is 27 before their birthday.
    return { age: Math.floor(age * 10) / 10, nextBirthday: next };
  }
}
