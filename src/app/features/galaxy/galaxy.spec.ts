import { Location } from '@angular/common';
import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AudioService } from '../../core/services/audio.service';
import { MotionService } from '../../core/services/motion.service';
import { PlanetDataService } from '../../core/services/planet-data.service';
import { heliocentricLongitude } from '../../core/utils/orbits';
import { aBody } from '../../../testing/planets';
import { Galaxy } from './galaxy';

const PLANETS = [
  aBody({ name: 'sun', companions: [] }),
  aBody({ name: 'earth', orbitDays: 365.25, axialTiltDeg: 23.44 }),
  aBody({ name: 'mars', orbitDays: 730.5, axialTiltDeg: 25.19 }),
  aBody({ name: 'saturn', hasRings: true }),
  aBody({ name: 'uranus', orbitDays: 3652.5, axialTiltDeg: 100 }),
];

const makeStubs = () => ({
  isReduced: signal(false),
  data: { planets: signal(PLANETS) },
  audio: { playClick: vi.fn() },
});

describe('Galaxy', () => {
  let fixture: ComponentFixture<Galaxy>;
  let host: HTMLElement;
  let stubs: ReturnType<typeof makeStubs>;

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-30T09:00:00Z') });
    stubs = makeStubs();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        { provide: PlanetDataService, useValue: stubs.data },
        { provide: AudioService, useValue: stubs.audio },
        { provide: MotionService, useValue: { isReduced: stubs.isReduced } },
      ],
    });
    fixture = TestBed.createComponent(Galaxy);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  const buttonLabelled = (label: string) =>
    [...host.querySelectorAll<HTMLButtonElement>('.controls button')].find((button) =>
      (button.ariaLabel ?? button.textContent).includes(label),
    )!;

  const dateField = () => host.querySelector<HTMLInputElement>('input[type=date]')!;

  it('renders every body as a link to its page', () => {
    const links = [...host.querySelectorAll('a.planet')];
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/sun',
      '/earth',
      '/mars',
      '/saturn',
      '/uranus',
    ]);
    expect(links[1]?.getAttribute('aria-label')).toBe('Open Earth details');
  });

  it('draws rings only around the planets that have them', () => {
    expect(host.querySelectorAll('.planet__rings')).toHaveLength(1);
    expect(host.querySelector('.orbit--saturn .planet__rings')).not.toBeNull();
  });

  it('plays a click when a planet is opened', () => {
    host.querySelector<HTMLElement>('.orbit--mars a')!.click();
    expect(stubs.audio.playClick).toHaveBeenCalled();
  });

  it('opens the planet nearest to a near miss, as fingers are larger than planets', () => {
    const placeAt = (name: string, x: number) => {
      const link = host.querySelector<HTMLElement>(`.orbit--${name} a`)!;
      vi.spyOn(link, 'getBoundingClientRect').mockReturnValue(new DOMRect(x, 100, 6, 6));
      return vi.spyOn(link, 'click').mockImplementation(() => undefined);
    };
    const earth = placeAt('earth', 100);
    const mars = placeAt('mars', 130);
    const click = (target: string, clientX: number, pointerType = 'touch') =>
      host
        .querySelector(target)!
        .dispatchEvent(
          new PointerEvent('click', { bubbles: true, clientX, clientY: 103, pointerType }),
        );

    click('.scene', 120);
    expect(mars).toHaveBeenCalledTimes(1);
    click('.scene', 200);
    click('.scene', 120, 'mouse');
    click('.orbit--sun a', 104);
    expect(earth).not.toHaveBeenCalled();
    expect(mars).toHaveBeenCalledTimes(1);
  });

  it('opens a planet that has moved on while the mouse button was down', () => {
    const link = host.querySelector<HTMLElement>('.orbit--mars a')!;
    const opened = vi.spyOn(link, 'click').mockReturnValue();
    const fire = (target: Element, type: string, clientX: number) =>
      target.dispatchEvent(
        new PointerEvent(type, { bubbles: true, clientX, clientY: 0, pointerType: 'mouse' }),
      );
    const scene = host.querySelector('.scene')!;
    fire(link, 'pointerdown', 100);
    fire(scene, 'click', 300);
    fire(scene, 'pointerdown', 100);
    fire(scene, 'click', 100);
    expect(opened).not.toHaveBeenCalled();
    fire(link, 'pointerdown', 100);
    fire(scene, 'click', 101);
    expect(opened).toHaveBeenCalledTimes(1);
  });

  it('tilts each body as the data says', () => {
    const axes = ['sun', 'earth', 'mars', 'uranus'].map((name) =>
      host.querySelector<HTMLElement>(`.orbit--${name}`)!.style.getPropertyValue('--axis'),
    );
    expect(axes).toEqual(['0deg', '23.44deg', '25.19deg', '-80deg']);
  });

  const angles = () =>
    ['earth', 'mars'].map((name) =>
      parseFloat(
        host.querySelector<HTMLElement>(`.orbit--${name}`)!.style.getPropertyValue('--angle'),
      ),
    );
  const pick = (value: string) => {
    dateField().value = value;
    dateField().dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };
  const press = (label: string) => {
    buttonLabelled(label).click();
    fixture.detectChanges();
  };
  /** Lets the animation run for a while. */
  const wait = (ms: number) => {
    vi.advanceTimersByTime(ms);
    fixture.detectChanges();
  };
  const isPressed = (label: string) => buttonLabelled(label).getAttribute('aria-checked');
  const path = () => TestBed.inject(Location).path();
  const daysBetween = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 86_400_000;

  it('starts with the sky of today, and shows the date while time passes', () => {
    expect(dateField().value).toBe('2026-12-30');
    expect(angles()[0]).toBeCloseTo(
      heliocentricLongitude('earth', new Date('2026-12-30T12:00Z')),
      3,
    );
    expect(isPressed('Month')).toBe('true');

    wait(2000);
    expect(daysBetween('2026-12-30', dateField().value)).toBeGreaterThan(55);
    expect(daysBetween('2026-12-30', dateField().value)).toBeLessThan(62);
    // The planets are where they are on the day in the field.
    const day = new Date(`${dateField().value}T12:00Z`);
    expect(Math.abs(angles()[1]! - heliocentricLongitude('mars', day))).toBeLessThan(1);
  });

  it.each([
    ['Day', 2],
    ['Month', 61],
    ['Year', 730],
  ])('passes a %s per second', (label, days) => {
    pick('2000-01-01');
    press(label);
    expect(path()).toBe('/galaxy');
    wait(2000);
    const passed = daysBetween('2000-01-01', dateField().value);
    expect(passed).toBeGreaterThanOrEqual(days * 0.95 - 1);
    expect(passed).toBeLessThanOrEqual(days * 1.02 + 1);
  });

  it('puts the planets in their places, holds them there, and has an address', () => {
    pick('2022-12-08'); // Mars and Earth on the same side of the Sun
    const [earth = 0, mars = 9] = angles();
    expect(Math.abs(earth - mars)).toBeLessThan(0.5);
    expect(path()).toBe('/galaxy?date=2022-12-08');
    expect(isPressed('Stop')).toBe('true');
    wait(1000);
    expect(angles()).toEqual([earth, mars]);
    expect(dateField().value).toBe('2022-12-08');
  });

  it('stops on the day that is shown', () => {
    wait(1000);
    press('Stop');
    const day = dateField().value;
    expect(path()).toBe(`/galaxy?date=${day}`);
    wait(1000);
    expect(dateField().value).toBe(day);
  });

  it('shows today on demand', () => {
    pick('1700-01-01');
    press('Today');
    expect(dateField().value).toBe('2026-12-30');
    expect(isPressed('Stop')).toBe('true');
  });

  it('stops on the last day it can calculate', () => {
    pick('3000-12-01');
    press('Year');
    wait(1000);
    expect(dateField().value).toBe('3000-12-31');
    expect(dateField().max).toBe('3000-12-31');
    expect(isPressed('Stop')).toBe('true');
  });

  it('takes the date from the address', () => {
    fixture.componentRef.setInput('date', '1969-07-20');
    fixture.detectChanges();
    expect(dateField().value).toBe('1969-07-20');
    expect(isPressed('Stop')).toBe('true');
    fixture.componentRef.setInput('date', 'soon');
    fixture.detectChanges();
    expect(dateField().value).toBe('2026-12-30');
    expect(isPressed('Month')).toBe('true');
  });

  it('waits while the user is in the field', () => {
    dateField().dispatchEvent(new Event('focus'));
    fixture.detectChanges();
    const before = angles();
    wait(1000);
    expect(dateField().value).toBe('2026-12-30');
    expect(angles()).toEqual(before);
    dateField().dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    wait(1000);
    expect(dateField().value > '2027-01-15').toBe(true);
  });

  it('goes back to today, and moves on, when the date is cleared', () => {
    pick('2022-12-08');
    pick('');
    expect(path()).toBe('/galaxy');
    expect(isPressed('Month')).toBe('true');
    wait(100);
    expect(dateField().value.slice(0, 4)).toMatch(/2026|2027/);
  });

  it('goes back to the state of the address when its own link is used', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/galaxy');
    const revisit = async () => {
      await router.navigateByUrl('/galaxy', { onSameUrlNavigation: 'reload' });
      fixture.detectChanges();
      expect(dateField().value).toBe('2026-12-30');
      expect(isPressed('Month')).toBe('true');
      expect(dateField().getAttribute('aria-invalid')).toBe('false');
    };
    pick('2022-12-08');
    await revisit();
    press('Year');
    wait(1000);
    await revisit();
    pick('1066-10-14');
    dateField().dispatchEvent(new Event('blur'));
    await revisit();
  });

  it('explains which days it can show, once the user has left the field', () => {
    pick('1066-10-14');
    expect(dateField().getAttribute('aria-invalid')).toBe('false');
    dateField().dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(dateField().getAttribute('aria-invalid')).toBe('true');
    expect(host.querySelector('mat-error')!.textContent).toContain('from 1600 to 3000');
    wait(100);
    expect(dateField().value).toBe('1066-10-14');

    press('Day');
    expect(dateField().getAttribute('aria-invalid')).toBe('false');
    expect(dateField().value > '2026-12-29').toBe(true);
  });

  it('stands still while motion is reduced, but still shows any day', () => {
    expect(host.querySelector('mat-button-toggle-group')).not.toBeNull();
    stubs.isReduced.set(true);
    fixture.detectChanges();
    const day = dateField().value;
    wait(1000);
    expect(dateField().value).toBe(day);
    expect(host.querySelector('mat-button-toggle-group')).toBeNull();
    pick('2022-12-08');
    const [earth = 0, mars = 9] = angles();
    expect(Math.abs(earth - mars)).toBeLessThan(0.5);
  });
});
