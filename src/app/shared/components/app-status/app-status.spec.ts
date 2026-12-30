import { Location } from '@angular/common';
import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { NavigationError, NavigationSkipped, NavigationStart, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { PlanetDataService } from '../../../core/services/planet-data.service';
import { AppStatus } from './app-status';

describe('AppStatus', () => {
  let fixture: ComponentFixture<AppStatus>;
  let host: HTMLElement;
  let data: ReturnType<typeof makeData>;
  let events: Subject<unknown>;
  const prepareExternalUrl = vi.fn((url: string) => `#/base${url}`);

  const makeData = () => ({
    error: signal<Error | undefined>(undefined),
    isLoading: signal(false),
    reload: vi.fn(),
  });

  beforeEach(() => {
    data = makeData();
    events = new Subject();
    TestBed.configureTestingModule({
      providers: [
        { provide: PlanetDataService, useValue: data },
        { provide: Router, useValue: { events } },
        { provide: Location, useValue: { prepareExternalUrl } },
      ],
    });
    fixture = TestBed.createComponent(AppStatus);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  const alert = () => host.querySelector('[role=alert]');

  it('shows nothing while all is well', () => {
    expect(host.children).toHaveLength(0);
  });

  it('says that the planets are loading', () => {
    data.isLoading.set(true);
    fixture.detectChanges();
    expect(host.querySelector('[role=status]')?.textContent).toContain('Loading');
  });

  it('announces that the data failed to load, and loads it again on demand', () => {
    data.error.set(new Error('offline'));
    fixture.detectChanges();
    expect(alert()?.textContent).toContain('planet data');
    host.querySelector('button')!.click();
    expect(data.reload).toHaveBeenCalled();
  });

  describe('when a page failed to load', () => {
    beforeEach(() => {
      events.next(new NavigationError(2, '/mars', new Error('Failed to fetch module')));
      fixture.detectChanges();
    });
    const button = (label: string) =>
      [...host.querySelectorAll('button')].find((b) => b.textContent.trim() === label)!;

    it('announces it, and opens the page from scratch on demand', () => {
      expect(alert()?.textContent).toContain('page');
      button('Try again').click();
      expect(window.location.hash).toBe('#/base/mars');
    });

    it('can be closed', () => {
      button('Close').click();
      fixture.detectChanges();
      expect(alert()).toBeNull();
    });

    it.each([
      new NavigationStart(3, '/galaxy'),
      new NavigationSkipped(3, '/galaxy', 'already there'),
    ])('makes way for the next navigation (%o)', (event) => {
      events.next(event);
      fixture.detectChanges();
      expect(alert()).toBeNull();
    });
  });
});
