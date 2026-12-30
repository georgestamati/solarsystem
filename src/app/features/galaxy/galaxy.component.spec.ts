import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { AudioService } from '../../core/services/audio.service';
import { FullscreenService } from '../../core/services/fullscreen.service';
import { type Planet, PlanetDataService } from '../../core/services/planet-data.service';
import { ThemeService } from '../../core/services/theme.service';
import { type VoiceCommand, VoiceService } from '../../core/services/voice.service';
import { GalaxyComponent } from './galaxy.component';

const PLANETS: Planet[] = [
  { name: 'sun' },
  { name: 'earth' },
  { name: 'mars' },
  { name: 'saturn', rings: '.rings' },
];

const ORBIT_MS = 40_000;

const makeStubs = () => ({
  data: { planets: signal(PLANETS) },
  voice: { commands$: new Subject<VoiceCommand>() },
  fullscreen: { isFullscreen: signal(false), toggle: jest.fn() },
  audio: { isMuted: signal(false), playClick: jest.fn(), toggleMute: jest.fn() },
  theme: { theme: signal<'dark' | 'light'>('dark'), toggle: jest.fn() },
});

describe('GalaxyComponent', () => {
  let fixture: ComponentFixture<GalaxyComponent>;
  let comp: GalaxyComponent;
  let host: HTMLElement;
  let navigate: jest.SpyInstance;
  let stubs: ReturnType<typeof makeStubs>;
  const updatePlaybackRate = jest.fn();

  beforeEach(() => {
    updatePlaybackRate.mockReset();
    // jsdom has no Web Animations: give every orbit one animation.
    Element.prototype.getAnimations = () => [
      {
        effect: { getTiming: () => ({ duration: ORBIT_MS }) },
        updatePlaybackRate,
      } as unknown as Animation,
    ];

    stubs = makeStubs();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: PlanetDataService, useValue: stubs.data },
        { provide: VoiceService, useValue: stubs.voice },
        { provide: FullscreenService, useValue: stubs.fullscreen },
        { provide: AudioService, useValue: stubs.audio },
        { provide: ThemeService, useValue: stubs.theme },
      ],
    });
    navigate = jest.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(GalaxyComponent);
    comp = fixture.componentInstance;
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, 'getAnimations');
  });

  const buttonLabelled = (label: string) =>
    [...host.querySelectorAll<HTMLButtonElement>('.speed-control__btn')].find((button) =>
      button.textContent.includes(label),
    )!;

  it('renders every body as a link to its page', () => {
    const links = [...host.querySelectorAll('a.planet')];
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/sun',
      '/earth',
      '/mars',
      '/saturn',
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

  it('runs at real speed by default', () => {
    expect(comp.speedMode()).toBe('real');
    expect(updatePlaybackRate).toHaveBeenLastCalledWith(1);
  });

  it('gives every orbit the same period in uniform mode', () => {
    buttonLabelled('Uniform').click();
    fixture.detectChanges();
    expect(updatePlaybackRate).toHaveBeenLastCalledWith(ORBIT_MS / 10_000);
  });

  it('switches to custom mode, at exactly that speed, when the slider moves', () => {
    const slider = host.querySelector<HTMLInputElement>('.speed-control__slider')!;
    slider.value = '50';
    slider.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(comp.speedMode()).toBe('custom');
    expect(updatePlaybackRate).toHaveBeenLastCalledWith(50);
  });

  it('enables custom mode from its button', () => {
    buttonLabelled('×').click();
    expect(comp.speedMode()).toBe('custom');
  });

  it.each(['abc', '0', '-1'])('ignores the invalid speed %s', (value) => {
    comp.onCustomSpeedChange({ target: { value } } as unknown as Event);
    expect(comp.customSpeed()).toBe(1);
    expect(comp.speedMode()).toBe('real');
  });

  it('applies the current speed to planets that load later', () => {
    comp.onCustomSpeedChange({ target: { value: '3' } } as unknown as Event);
    fixture.detectChanges();
    updatePlaybackRate.mockReset();

    stubs.data.planets.set([...PLANETS, { name: 'venus' }]);
    fixture.detectChanges();
    expect(updatePlaybackRate).toHaveBeenCalledWith(3);
  });

  it('navigates on a voice command that names a planet', () => {
    stubs.voice.commands$.next({ type: 'home' });
    stubs.voice.commands$.next({ type: 'navigate' });
    expect(navigate).not.toHaveBeenCalled();

    stubs.voice.commands$.next({ type: 'navigate', payload: 'jupiter' });
    expect(navigate).toHaveBeenCalledWith('/jupiter');
  });
});
