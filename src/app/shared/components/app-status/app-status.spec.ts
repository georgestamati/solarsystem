import { Location } from '@angular/common';
import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { NavigationError, NavigationSkipped, NavigationStart, Router } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { PlanetDataService } from '../../../core/services/planet-data.service';
import { VoiceService } from '../../../core/services/voice.service';
import { AppStatus } from './app-status';

describe('AppStatus', () => {
  let fixture: ComponentFixture<AppStatus>;
  let host: HTMLElement;
  let data: ReturnType<typeof makeData>;
  let events: Subject<unknown>;
  let updates: ReturnType<typeof makeUpdates>;
  const voice = { failure: signal<string | undefined>(undefined) };
  const go = vi.fn();
  let main: HTMLElement;

  const makeData = () => ({
    error: signal<Error | undefined>(undefined),
    isLoading: signal(false),
    reload: vi.fn(),
  });

  const makeUpdates = () => ({
    versionUpdates: new Subject<{ type: string }>(),
    unrecoverable: new Subject<unknown>(),
    isEnabled: true,
    checkForUpdate: vi.fn().mockRejectedValue(new Error('offline')),
  });

  beforeEach(() => {
    voice.failure.set(undefined);
    main = document.body.appendChild(document.createElement('main'));
    main.id = 'main';
    main.tabIndex = -1;
    data = makeData();
    events = new Subject();
    updates = makeUpdates();
    TestBed.configureTestingModule({
      providers: [
        { provide: PlanetDataService, useValue: data },
        { provide: Router, useValue: { events } },
        { provide: SwUpdate, useValue: updates },
        { provide: VoiceService, useValue: voice },
        { provide: Location, useValue: { go } },
      ],
    });
    fixture = TestBed.createComponent(AppStatus);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => main.remove());

  const alert = () => host.querySelector('[role=alert]');

  it('shows nothing while all is well', () => {
    expect(host.textContent).toBe('');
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
    expect(document.activeElement).toBe(main);
  });

  it('says why voice commands have stopped', () => {
    voice.failure.set('No microphone');
    fixture.detectChanges();
    expect(alert()?.textContent).toContain('No microphone');
    host.querySelector('button')!.click();
    fixture.detectChanges();
    expect(alert()).toBeNull();
    expect(document.activeElement).toBe(main);
  });

  describe('when there is a new version', () => {
    it('looks for one whenever the user comes back to the app', () => {
      const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
      const comeOrGo = () => document.dispatchEvent(new Event('visibilitychange'));
      comeOrGo();
      expect(updates.checkForUpdate).not.toHaveBeenCalled();

      visibility.mockReturnValue('visible');
      comeOrGo();
      expect(updates.checkForUpdate).toHaveBeenCalledTimes(1);

      updates.isEnabled = false;
      comeOrGo();
      expect(updates.checkForUpdate).toHaveBeenCalledTimes(1);
      visibility.mockRestore();
    });

    const later = () =>
      [...host.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Later')!;

    it('offers to load it once it is ready, and not before', () => {
      updates.versionUpdates.next({ type: 'VERSION_DETECTED' });
      fixture.detectChanges();
      expect(alert()).toBeNull();

      updates.versionUpdates.next({ type: 'VERSION_READY' });
      fixture.detectChanges();
      expect(alert()?.textContent).toContain('new version');
      expect(host.querySelector('button')?.textContent.trim()).toBe('Reload');

      later().click();
      fixture.detectChanges();
      expect(alert()).toBeNull();
      expect(document.activeElement).toBe(main);
    });

    it('says when the files of this one are gone', () => {
      updates.unrecoverable.next({ type: 'UNRECOVERABLE_STATE', reason: 'gone' });
      fixture.detectChanges();
      expect(alert()?.textContent).toContain('out of date');
    });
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
      expect(go).toHaveBeenCalledWith('/mars'); // jsdom cannot reload; the browser tests do
    });

    it('can be closed', () => {
      button('Close').click();
      fixture.detectChanges();
      expect(alert()).toBeNull();
      expect(document.activeElement).toBe(main);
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
