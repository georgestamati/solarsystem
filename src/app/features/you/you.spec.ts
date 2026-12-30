import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { providePlanets } from '../../../testing/planets';
import { You } from './you';

describe('You', () => {
  let fixture: ComponentFixture<You>;
  let host: HTMLElement;

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2020-01-01T12:00:00Z'), toFake: ['Date'] });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        providePlanets([
          { name: 'sun', companions: [] },
          { name: 'earth', gravity: 10, orbitDays: 365.25 },
          { name: 'mars', gravity: 4, orbitDays: 730.5 },
        ]),
      ],
    });
    fixture = TestBed.createComponent(You);
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  });
  afterEach(() => vi.useRealTimers());

  const enter = (type: string, value: string) => {
    const field = host.querySelector<HTMLInputElement>(`input[type=${type}]`)!;
    field.value = value;
    field.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const figures = () =>
    [...host.querySelectorAll('li')].map((planet) => [
      planet.querySelector('h2')!.textContent.trim(),
      ...[...planet.querySelectorAll('dd')].map((cell) => cell.textContent.trim()),
    ]);

  it('starts with an example, for the planets but not for the Sun', () => {
    expect(figures()).toEqual([
      ['Earth', '70 kg', '20.0 years', '1 Jan 2021'],
      ['Mars', '28 kg', '10.0 years', '1 Jan 2022'],
    ]);
  });

  it('calculates with what the user enters', () => {
    enter('number', '50.5');
    enter('date', '2018-12-31');
    expect(figures()[1]).toEqual(['Mars', '20.2 kg', '0.5 years', '31 Dec 2020']);
  });

  it.each([
    ['2000-01-02', '19.9 years', '2 Jan 2020'],
    ['2001-01-01', '19.0 years', '1 Jan 2021'],
    ['2004-02-29', '15.8 years', '29 Feb 2020'],
    ['2020-01-01', '0.0 years', '1 Jan 2021'],
  ])('keeps the birthday of %s on Earth, and the age until then', (date, age, birthday) => {
    enter('date', date);
    expect(figures()[0]?.slice(2)).toEqual([age, birthday]);
  });

  it.each(['', '0', '0.5', '-5', '501'])('explains why it cannot use the weight "%s"', (weight) => {
    enter('number', weight);
    expect(figures()[1]).toEqual(['Mars', '—', '10.0 years', '1 Jan 2022']);
    const field = host.querySelector('input[type=number]')!;
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(host.querySelector(`#${field.getAttribute('aria-describedby')!}`)).not.toBeNull();
  });

  it('uses what was entered before the app started', () => {
    // Prerendered fields already have the user's values when the component takes over.
    const other = TestBed.createComponent(You);
    const element = other.nativeElement as HTMLElement;
    element.querySelector<HTMLInputElement>('input[type=number]')!.value = '100';
    other.detectChanges();
    expect(element.querySelector('li dd')!.textContent).toBe('100 kg');
  });

  it('knows that a new day has come', () => {
    vi.setSystemTime(new Date('2020-01-02T12:00:00Z'));
    document.dispatchEvent(new Event('visibilitychange'));
    fixture.detectChanges();
    enter('date', '2020-01-02');
    expect(figures()[0]?.slice(2)).toEqual(['0.0 years', '2 Jan 2021']);
  });

  it.each(['', '2020-01-02', '1850-01-01'])('does the same for the birthday "%s"', (date) => {
    enter('date', date);
    expect(figures()[1]).toEqual(['Mars', '28 kg', '—', '—']);
    expect(host.textContent).toContain('from 1900 until today');
  });
});
