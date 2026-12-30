import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MotionService } from '../../core/services/motion.service';
import { providePlanets } from '../../../testing/planets';
import { Distances } from './distances';

describe('Distances', () => {
  const isReduced = signal(false);

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: MotionService, useValue: { isReduced } },
        providePlanets([
          { name: 'sun', companions: [], diameterKm: 1_400_000 },
          { name: 'earth', distanceKm: 150_000_000 },
          { name: 'mars', distanceKm: 230_000_000 },
        ]),
      ],
    });
    const fixture = TestBed.createComponent(Distances);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const track = host.querySelector('.distances__track')!;
    return {
      fixture,
      host,
      buttons: () => [...host.querySelectorAll('button')],
      position: () => host.querySelector('.distances__position')!.textContent,
      /** Brings a point of the track into the middle of the screen. */
      scrollTo: (px: number) => {
        vi.spyOn(track, 'getBoundingClientRect').mockReturnValue({
          top: window.innerHeight / 2 - px,
        } as DOMRect);
        document.body.dispatchEvent(new Event('scroll'));
        fixture.detectChanges();
      },
    };
  };
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('has every body at its distance, and in its size', () => {
    const { host } = setup();
    const tops = [...host.querySelectorAll<HTMLElement>('li')].map((stop) =>
      stop.style.getPropertyValue('--top'),
    );
    expect(tops).toEqual(['0', '1500', '2300']);
    const sun = host.querySelector<HTMLElement>('.distances__body')!;
    expect(sun.style.getPropertyValue('--size')).toBe('14');
    expect(host.querySelectorAll('li')[1]?.textContent).toContain('Sunlight takes 8.3 minutes');
  });

  it('tells how far the user has come', () => {
    const { position, scrollTo, buttons } = setup();
    scrollTo(1800);
    expect(position()).toContain('180 million km');
    expect(position()).toContain('10 minutes');
    expect(buttons().map(({ textContent }) => textContent.trim())).toEqual([
      'Previous: Earth',
      'Next: Mars',
    ]);

    scrollTo(-300);
    expect(position()).toContain('0 million km');
    expect(buttons()[0]?.getAttribute('aria-disabled')).toBe('true');
    scrollTo(9000);
    expect(position()).toContain('230 million km');
    expect(buttons()[1]?.getAttribute('aria-disabled')).toBe('true');
  });

  it.each([
    [false, 'smooth'],
    [true, 'instant'],
  ])('jumps to the next body (less motion: %s)', (isLess, behavior) => {
    isReduced.set(isLess);
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView').mockReturnValue();
    const { host, fixture, scrollTo, buttons } = setup();
    scrollTo(3);
    buttons()[1]?.click();
    fixture.detectChanges();
    expect(scroll).toHaveBeenCalledWith({ block: 'center', behavior });
    expect(scroll.mock.contexts[0]).toBe(host.querySelectorAll('.distances__body')[1]);
    // On the way, a second press leads further.
    expect(buttons()[1]?.textContent).toContain('Mars');
    const status = () => host.querySelector('[role=status]')?.textContent;
    expect(status()).toBe('');

    scrollTo(1500);
    vi.advanceTimersByTime(300);
    fixture.detectChanges();
    expect(status()).toBe('Earth, sunlight takes 8.3 minutes');
  });

  it('does nothing at the end of the way', () => {
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView').mockReturnValue();
    const { scrollTo, buttons } = setup();
    scrollTo(2300);
    buttons()[1]?.click();
    expect(scroll).not.toHaveBeenCalled();
  });

  it('stops listening when the page is left', () => {
    const { fixture, host } = setup();
    const track = host.querySelector('.distances__track')!;
    const measured = vi.spyOn(track, 'getBoundingClientRect');
    document.body.dispatchEvent(new Event('scroll'));
    window.dispatchEvent(new Event('resize'));
    expect(measured).toHaveBeenCalledTimes(2);
    fixture.destroy();
    document.body.dispatchEvent(new Event('scroll'));
    window.dispatchEvent(new Event('resize'));
    expect(measured).toHaveBeenCalledTimes(2);
  });
});
