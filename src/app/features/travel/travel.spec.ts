import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { providePlanets } from '../../../testing/planets';
import { Travel } from './travel';

describe('Travel', () => {
  it('tells how long each trip takes, the shortest first', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        providePlanets([
          { name: 'sun', companions: [] },
          { name: 'venus', distanceKm: 108_200_000 },
          {
            name: 'earth',
            distanceKm: 149_600_000,
            moons: [{ name: 'moon', distanceKm: 384_400 }],
          },
          { name: 'mars', distanceKm: 228_000_000 },
        ]),
      ],
    });
    const fixture = TestBed.createComponent(Travel);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const times = () =>
      [...host.querySelectorAll('tbody tr')].map((row) => [
        row.querySelector('th')!.textContent.trim(),
        row.querySelector('td:last-child')!.textContent,
      ]);
    expect(times()).toEqual([
      ['Moon', '160.17 days'],
      ['Venus', '47.2 years'],
      ['Mars', '89.4 years'],
      ['Sun', '170.7 years'],
    ]);

    // The second time changes nothing.
    for (let i = 0; i < 2; i++) {
      [...host.querySelectorAll('button')].at(-1)!.click();
      fixture.detectChanges();
      expect(host.querySelector('[aria-selected=true]')?.textContent.trim()).toBe('Light');
    }
    expect(host.querySelector('[role=status]')?.textContent).toBe('Light: 1,079,251,200 km/h');
    expect(times()).toEqual([
      ['Moon', '1.3 seconds'],
      ['Venus', '2.3 minutes'],
      ['Mars', '4.4 minutes'],
      ['Sun', '8.3 minutes'],
    ]);
  });
});
