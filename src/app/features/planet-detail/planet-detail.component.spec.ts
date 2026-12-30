import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Router } from '@angular/router';
import { signal } from '@angular/core';
import { Subject } from 'rxjs';
import { PlanetDetailComponent } from './planet-detail.component';
import { PlanetDataService, type Planet } from '../../core/services/planet-data.service';
import { VoiceService, type VoiceCommand } from '../../core/services/voice.service';

const EARTH: Planet = {
  name: 'earth',
  diameterKm: 12756,
  description: { Type: 'Terrestrial', 'Distance from Sun': '149.6M km' },
  facts: ['Earth is the only known planet with life'],
  moons: [{ name: 'moon', description: {}, pos: { top: '0', left: '0', scale: '1' } }],
  contents: {
    profile: { title: 'Profile' },
    introduction: { title: 'Introduction', content: ['Earth intro text'] },
    description: { title: 'Description', content: ['Earth description text'] },
  },
};
const PLANETS = [EARTH, { name: 'mars', diameterKm: 6779 }];

const makeStubs = () => ({
  data: {
    planets: signal(PLANETS),
    getPlanet: jest.fn((n: string) => PLANETS.find((p) => p.name === n)),
  },
  voice: { commands$: new Subject<VoiceCommand>(), start: jest.fn(), stop: jest.fn() },
});

describe('PlanetDetailComponent', () => {
  let fixture: ComponentFixture<PlanetDetailComponent>;
  let comp: PlanetDetailComponent;
  let router: Router;
  let stubs: ReturnType<typeof makeStubs>;

  beforeEach(async () => {
    stubs = makeStubs();

    Object.defineProperty(window, 'speechSynthesis', {
      writable: true,
      value: { speak: jest.fn(), cancel: jest.fn() },
    });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      writable: true,
      value: jest.fn().mockImplementation((t: string) => ({ text: t })),
    });

    await TestBed.configureTestingModule({
      imports: [PlanetDetailComponent],
      providers: [
        provideRouter([]),
        { provide: PlanetDataService, useValue: stubs.data },
        { provide: VoiceService, useValue: stubs.voice },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PlanetDetailComponent);
    comp = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.componentRef.setInput('planetName', 'earth');
    fixture.detectChanges();
  });

  it('should create', () => expect(comp).toBeTruthy());
  it('starts voice recognition', () => expect(stubs.voice.start).toHaveBeenCalled());

  it('planet() resolves from data service', () => {
    expect(comp.planet()?.name).toBe('earth');
  });

  it('planet() returns null when param is empty', () => {
    fixture.componentRef.setInput('planetName', '');
    expect(comp.planet()).toBeNull();
  });

  it('activeTab defaults to null', () => expect(comp.activeTab()).toBeNull());

  it('toggleTab() sets the active tab', () => {
    comp.toggleTab('profile');
    expect(comp.activeTab()).toBe('profile');
  });

  it('toggleTab() on same tab closes it', () => {
    comp.toggleTab('intro');
    comp.toggleTab('intro');
    expect(comp.activeTab()).toBeNull();
  });

  it('hoveredMoon defaults to null', () => expect(comp.hoveredMoon()).toBeNull());

  it('hoverMoon() sets and clears hoveredMoon', () => {
    const moon = EARTH.moons![0];
    comp.hoverMoon(moon);
    expect(comp.hoveredMoon()).toBe(moon);
    comp.hoverMoon(null);
    expect(comp.hoveredMoon()).toBeNull();
  });

  it('moonImageUrl() returns the map of the moon', () => {
    expect(comp.moonImageUrl('mars', 'phobos')).toBe('url("img/moons/mars/phobos.jpg")');
  });

  it('moonImageUrl() uses the planet maps on the Sun page', () => {
    expect(comp.moonImageUrl('sun', 'mars')).toBe('url("img/planets/mars.jpg")');
  });

  it('openGallery() sets galleryImages and opens modal', () => {
    comp.openGallery();
    expect(comp.galleryImages()).toEqual(['img/planets/earth-hd.jpg']);
    expect(comp.modalOpen()).toBe(true);
  });

  it('openGallery() does nothing when no planet', () => {
    fixture.componentRef.setInput('planetName', '');
    fixture.detectChanges();
    comp.openGallery();
    expect(comp.modalOpen()).toBe(false);
  });

  it('closeModal() closes the modal', () => {
    comp.openGallery();
    comp.closeModal();
    expect(comp.modalOpen()).toBe(false);
  });

  it('nextSlide() advances index', () => {
    comp.galleryImages.set(['a', 'b', 'c']);
    comp.nextSlide();
    expect(comp.modalIndex()).toBe(1);
  });

  it('nextSlide() wraps around', () => {
    comp.galleryImages.set(['a', 'b', 'c']);
    comp.modalIndex.set(2);
    comp.nextSlide();
    expect(comp.modalIndex()).toBe(0);
  });

  it('prevSlide() wraps to last', () => {
    comp.galleryImages.set(['a', 'b', 'c']);
    comp.prevSlide();
    expect(comp.modalIndex()).toBe(2);
  });

  it('onModalKeydown Escape closes modal', () => {
    comp.openGallery();
    comp.onModalKeydown({ key: 'Escape' } as KeyboardEvent);
    expect(comp.modalOpen()).toBe(false);
  });

  it('onModalKeydown ArrowLeft calls prevSlide', () => {
    comp.galleryImages.set(['a', 'b', 'c']);
    comp.modalIndex.set(2);
    comp.onModalKeydown({ key: 'ArrowLeft' } as KeyboardEvent);
    expect(comp.modalIndex()).toBe(1);
  });

  it('onModalKeydown ArrowRight calls nextSlide', () => {
    comp.galleryImages.set(['a', 'b', 'c']);
    comp.onModalKeydown({ key: 'ArrowRight' } as KeyboardEvent);
    expect(comp.modalIndex()).toBe(1);
  });

  it('descriptionEntries() returns key/value pairs', () => {
    expect(comp.descriptionEntries()).toContainEqual({ key: 'Type', value: 'Terrestrial' });
  });

  it('descriptionEntries() returns [] for planet without description', () => {
    fixture.componentRef.setInput('planetName', 'mars');
    fixture.detectChanges();
    expect(comp.descriptionEntries()).toEqual([]);
  });

  it('navigatePlanet() navigates by url', () => {
    const spy = jest.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    comp.navigatePlanet('mars');
    expect(spy).toHaveBeenCalledWith('/mars');
  });

  it('readActiveText() speaks intro content', () => {
    comp.toggleTab('intro');
    comp.readActiveText();
    expect(window.speechSynthesis.speak).toHaveBeenCalled();
  });

  it('readActiveText() speaks description content', () => {
    comp.toggleTab('description');
    comp.readActiveText();
    expect(window.speechSynthesis.speak).toHaveBeenCalled();
  });

  it('readActiveText() does nothing when no tab active', () => {
    (window.speechSynthesis.speak as jest.Mock).mockClear();
    comp.readActiveText();
    expect(window.speechSynthesis.speak).not.toHaveBeenCalled();
  });

  it('readActiveText() does nothing when no planet', () => {
    fixture.componentRef.setInput('planetName', '');
    fixture.detectChanges();
    comp.toggleTab('intro');
    (window.speechSynthesis.speak as jest.Mock).mockClear();
    comp.readActiveText();
    expect(window.speechSynthesis.speak).not.toHaveBeenCalled();
  });

  it('readActiveText() with profile tab produces no speech (empty content)', () => {
    comp.toggleTab('profile');
    (window.speechSynthesis.speak as jest.Mock).mockClear();
    comp.readActiveText();
    expect(window.speechSynthesis.speak).not.toHaveBeenCalled();
  });

  it('readActiveText() does not speak when intro content is undefined', () => {
    const noContentPlanet: Planet = { name: 'venus', diameterKm: 12104 };
    stubs.data.getPlanet.mockReturnValue(noContentPlanet);
    stubs.data.planets.set([noContentPlanet]);
    fixture.componentRef.setInput('planetName', 'venus');
    fixture.detectChanges();
    comp.toggleTab('intro');
    (window.speechSynthesis.speak as jest.Mock).mockClear();
    comp.readActiveText();
    expect(window.speechSynthesis.speak).not.toHaveBeenCalled();
  });

  it('voice sidebar command opens tab', () => {
    stubs.voice.commands$.next({ type: 'sidebar', payload: 'profile' });
    expect(comp.activeTab()).toBe('profile');
  });

  it('voice sidebar command without payload does not toggle tab', () => {
    stubs.voice.commands$.next({ type: 'sidebar' }); // no payload
    expect(comp.activeTab()).toBeNull();
  });

  it('voice gallery command opens gallery', () => {
    stubs.voice.commands$.next({ type: 'gallery' });
    expect(comp.modalOpen()).toBe(true);
  });

  it('voice home command navigates to galaxy', () => {
    const spy = jest.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    stubs.voice.commands$.next({ type: 'home' });
    expect(spy).toHaveBeenCalledWith('/galaxy');
  });

  it('voice navigate command navigates to planet', () => {
    const spy = jest.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    stubs.voice.commands$.next({ type: 'navigate', payload: 'mars' });
    expect(spy).toHaveBeenCalledWith('/mars');
  });

  it('effect redirects to galaxy for unknown planet', () => {
    const spy = jest.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture.componentRef.setInput('planetName', 'pluto');
    fixture.detectChanges();
    expect(spy).toHaveBeenCalledWith('/galaxy');
  });

  it('effect does NOT redirect when planet param is empty string', () => {
    const spy = jest.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    spy.mockClear();
    fixture.componentRef.setInput('planetName', '');
    fixture.detectChanges();
    // empty name -> guard if (missing) is false -> no redirect
    expect(spy).not.toHaveBeenCalled();
  });

  it('effect does NOT redirect when planet list is still empty (loading)', () => {
    const emptyDataStub = {
      planets: signal([] as Planet[]),
      getPlanet: jest.fn(() => undefined),
    };
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [PlanetDetailComponent],
      providers: [
        provideRouter([]),
        { provide: PlanetDataService, useValue: emptyDataStub },
        { provide: VoiceService, useValue: stubs.voice },
      ],
    });
    const f = TestBed.createComponent(PlanetDetailComponent);
    f.componentRef.setInput('planetName', 'earth');
    const spy = jest.spyOn(TestBed.inject(Router), 'navigateByUrl');
    f.detectChanges();
    // planets().length === 0 -> loaded = false -> no redirect
    expect(spy).not.toHaveBeenCalled();
  });

  it('stops voice recognition on destroy', () => {
    fixture.destroy();
    expect(stubs.voice.stop).toHaveBeenCalled();
  });

  it('cancels speech synthesis on destroy', () => {
    fixture.destroy();
    expect(window.speechSynthesis.cancel).toHaveBeenCalled();
  });
});
