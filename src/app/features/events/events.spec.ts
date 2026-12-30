import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Events } from './events';

describe('Events', () => {
  afterEach(() => vi.useRealTimers());

  it('lists the next alignments, with links to the galaxy on that day', () => {
    vi.useFakeTimers({ now: new Date('2027-01-01T12:00:00Z'), toFake: ['Date'] });
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Events);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const events = [...host.querySelectorAll('li')];
    expect(events).toHaveLength(12);
    const mars = events.find((event) => event.textContent.includes('Mars opposite the Sun'))!;
    expect(mars.querySelector('time')?.textContent).toBe('19 February 2027');
    expect(mars.querySelector('a')?.getAttribute('href')).toBe('/galaxy?date=2027-02-19');
    const mercury = events.find((event) => event.textContent.includes('Mercury between'))!;
    expect(mercury.textContent).toContain('lost in the light of the Sun');
    const uranus = events.find((event) => event.textContent.includes('Uranus'))!;
    expect(uranus.textContent).toContain('telescope');
  });

  it('keeps an event until the end of its day', () => {
    vi.useFakeTimers({ now: new Date('2027-02-19T23:00:00Z'), toFake: ['Date'] });
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Events);
    fixture.detectChanges();
    const first = (fixture.nativeElement as HTMLElement).querySelector('li');
    expect(first?.textContent).toContain('Mars opposite the Sun');
  });
});
