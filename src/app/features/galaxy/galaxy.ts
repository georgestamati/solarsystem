import {
  afterNextRender,
  afterRenderEffect,
  Component,
  computed,
  type ElementRef,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { Location, TitleCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { AudioService } from '../../core/services/audio.service';
import { MotionService } from '../../core/services/motion.service';
import {
  isStar,
  type Planet,
  PlanetDataService,
  type Star,
} from '../../core/services/planet-data.service';
import { parseDateValue, toDateValue } from '../../core/utils/dates';
import { heliocentricLongitude, moonLongitude, MS_PER_DAY } from '../../core/utils/orbits';
import { DAYS_PER_YEAR } from '../../core/utils/profile';
import { onRevisit } from '../../core/utils/revisit';
import { cssUrl, moonTexture } from '../../core/utils/textures';
import { Parallax } from '../../shared/directives/parallax';
import { Invalid } from '../../shared/directives/invalid';
import { TexturePipe } from '../../shared/pipes/texture-pipe';

export type Speed = 'still' | 'day' | 'month' | 'year';

/** What passes in a second. */
const SPEEDS: Array<{ id: Speed; label: string; days: number }> = [
  { id: 'still', label: 'Stop', days: 0 },
  { id: 'day', label: 'Day', days: 1 },
  { id: 'month', label: 'Month', days: DAYS_PER_YEAR / 12 },
  { id: 'year', label: 'Year', days: DAYS_PER_YEAR },
];
const DEFAULT_SPEED = 'month';

/** The formula for the positions holds for longer, but not today's calendar. */
const MIN_DATE = '1600-01-01';
const MAX_DATE = '3000-12-31';
const MAX_TIME = new Date(`${MAX_DATE}T23:00:00Z`);

/** Noon in UTC, like all days here, of what is today for the user. */
const today = (): Date => new Date(`${toDateValue(new Date())}T12:00:00Z`);

/** After a pause, such as in a hidden tab, time goes on from where it was. */
const MAX_FRAME_MS = 100;

/** Half the size that is recommended for touch targets. */
const TOUCH_RADIUS_PX = 22;

@Component({
  selector: 'app-galaxy',
  imports: [
    Invalid,
    MatButtonToggle,
    MatButtonToggleGroup,
    MatError,
    MatFormField,
    MatIcon,
    MatIconButton,
    MatInput,
    MatLabel,
    MatTooltip,
    Parallax,
    RouterLink,
    TexturePipe,
    TitleCasePipe,
  ],
  templateUrl: './galaxy.html',
  styleUrl: './galaxy.scss',
})
export class Galaxy {
  protected readonly audio = inject(AudioService);
  private readonly location = inject(Location);
  /** Time stands still then, so there is no speed to control. */
  protected readonly isMotionReduced = inject(MotionService).isReduced;

  readonly planets = inject(PlanetDataService).planets;
  protected readonly speeds = SPEEDS;

  /** Query param `?date=1969-07-20`, so that a sky has an address. */
  readonly date = input<string>();
  private readonly requestedTime = computed(() => parseDateValue(this.date(), MIN_DATE, MAX_DATE));

  /** The moment that is shown, and how fast it moves on. */
  private readonly time = linkedSignal(() => this.requestedTime() ?? today());
  protected readonly speed = linkedSignal<Speed>(() =>
    this.requestedTime() ? 'still' : DEFAULT_SPEED,
  );
  private readonly daysPerSecond = computed(
    () => SPEEDS.find(({ id }) => id === this.speed())?.days ?? 0,
  );
  /** Not while the user is in the field, so that it goes on showing what is in the sky. */
  private readonly isMoving = computed(
    () => this.daysPerSecond() > 0 && !this.isMotionReduced() && !this.isEditing(),
  );
  /** As in the date field, whatever the time zone of the user. */
  private readonly day = computed(() => this.time().toISOString().slice(0, 10));

  /** Whether the user has left a day in the field that cannot be shown. */
  protected readonly isDateInvalid = signal(false);
  protected readonly isEditing = signal(false);

  protected readonly moonTexture = cssUrl(moonTexture('earth', 'moon'));

  private readonly galaxyRef = viewChild.required<ElementRef<HTMLElement>>('galaxyRef');
  private readonly dateField = viewChild.required<ElementRef<HTMLInputElement>>('dateField');

  constructor() {
    // The prerendered field can be used before the app has started.
    afterNextRender({
      earlyRead: () => {
        const field = this.dateField().nativeElement;
        if (document.activeElement === field) {
          this.isEditing.set(true);
        } else {
          this.onDateBlur();
        }
        if (!this.requestedTime()) {
          // Also takes a date out of the address that cannot be shown.
          this.updateAddress('');
          this.showDate(field.value);
        }
      },
    });

    // Not a binding, which would write over what the user is typing.
    afterRenderEffect({
      write: () => {
        const day = this.day();
        if (!this.isEditing() && !this.isDateInvalid()) {
          const field = this.dateField().nativeElement;
          // Not in the template either: Chromium clears a half typed date when these are written.
          field.min ||= MIN_DATE;
          field.max ||= MAX_DATE;
          field.value = day;
        }
      },
    });

    afterRenderEffect({
      write: (onCleanup) => {
        if (!this.isMoving()) {
          return;
        }
        let last: number | undefined;
        const move = (now: number): void => {
          // The clean-up comes too late for a frame that is already due.
          if (this.isMoving()) {
            this.moveOn(Math.min(now - (last ?? now), MAX_FRAME_MS));
            last = now;
            frame = requestAnimationFrame(move);
          }
        };
        let frame = requestAnimationFrame(move);
        onCleanup(() => cancelAnimationFrame(frame));
      },
    });

    onRevisit(() => this.reset());
  }

  /** Upside down, the axis of a planet looks the same, but its shadow would change sides. */
  protected axis(body: Star | Planet): string {
    if (isStar(body)) {
      return '0deg';
    }
    const tilt = body.axialTiltDeg;
    return `${tilt > 90 ? tilt - 180 : tilt}deg`;
  }

  /** How far a body has turned around the Sun, or the Moon around the Earth. */
  protected angle(body: Star | Planet): string {
    return `${heliocentricLongitude(body.name, this.time())}deg`;
  }

  /** At 0 the Moon is behind the Earth as we look at it, which is at 90 degrees. */
  protected readonly moonAngle = computed(() => `${moonLongitude(this.time()) - 90}deg`);

  protected hasRings(body: Star | Planet): boolean {
    return !isStar(body) && body.hasRings === true;
  }

  protected setSpeed(speed: Speed): void {
    if (speed === 'still') {
      this.showDate(this.day());
    } else {
      this.speed.set(speed);
      this.isDateInvalid.set(false);
      this.updateAddress('');
    }
  }

  protected onDateChange(event: Event): void {
    const { value, validity } = event.target as HTMLInputElement;
    if (value) {
      this.showDate(value);
    } else if (!validity.badInput) {
      // The field has been cleared, and not only one part of the date.
      this.updateAddress('');
      this.time.set(today());
      this.speed.set(DEFAULT_SPEED);
    }
  }

  /** Not before the user has left the field: on the way to 1969, the year is 1, 19 and 196. */
  protected onDateBlur(): void {
    const { value, validity } = this.dateField().nativeElement;
    this.isDateInvalid.set(
      validity.badInput || (value !== '' && !parseDateValue(value, MIN_DATE, MAX_DATE)),
    );
    this.isEditing.set(false);
  }

  protected showToday(): void {
    this.showDate(toDateValue(new Date()));
  }

  /** Puts the planets where they are on that day, and holds them there. */
  private showDate(value: string): void {
    const time = parseDateValue(value, MIN_DATE, MAX_DATE);
    if (time) {
      this.time.set(time);
      this.speed.set('still');
      this.isDateInvalid.set(false);
      this.updateAddress(`date=${value}`);
    }
  }

  private moveOn(elapsedMs: number): void {
    const days = (elapsedMs / 1000) * this.daysPerSecond();
    const time = new Date(this.time().getTime() + days * MS_PER_DAY);
    if (time > MAX_TIME) {
      this.showDate(MAX_DATE);
    } else {
      this.time.set(time);
    }
  }

  /** Back to what the address says. */
  private reset(): void {
    const time = this.requestedTime();
    this.time.set(time ?? today());
    this.speed.set(time ? 'still' : DEFAULT_SPEED);
    this.isDateInvalid.set(false);
  }

  /** Not by the router, for which this would be a new page. */
  private updateAddress(query: string): void {
    this.location.replaceState('/galaxy', query, this.location.getState());
  }

  /** The planet under the mouse when its button went down. */
  private pressed?: { link: HTMLElement; x: number; y: number } | undefined;

  protected rememberPlanet({ target, clientX: x, clientY: y }: PointerEvent): void {
    const link = (target as Element).closest<HTMLElement>('a.planet');
    this.pressed = link ? { link, x, y } : undefined;
  }

  /** On phones most planets are too small to hit with a finger, so a near miss counts. */
  protected openNearest(event: MouseEvent): void {
    const { target, clientX, clientY } = event;
    const pressed = this.pressed;
    this.pressed = undefined;
    if ((target as Element).closest('a')) {
      return;
    }
    if ((event as PointerEvent).pointerType === 'mouse') {
      // The planet may have moved on before the button was released.
      if (pressed && Math.hypot(pressed.x - clientX, pressed.y - clientY) <= TOUCH_RADIUS_PX) {
        pressed.link.click();
      }
      return;
    }
    const links = [...this.galaxyRef().nativeElement.querySelectorAll<HTMLElement>('a.planet')];
    const [nearest] = links
      .map((link) => {
        // The link itself is tilted along with the planet's axis, but keeps its centre.
        const { x, y, width, height } = link.getBoundingClientRect();
        return { link, distance: Math.hypot(x + width / 2 - clientX, y + height / 2 - clientY) };
      })
      .sort((a, b) => a.distance - b.distance);
    if (nearest && nearest.distance <= TOUCH_RADIUS_PX) {
      nearest.link.click();
    }
  }
}
