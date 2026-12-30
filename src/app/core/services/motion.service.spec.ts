import { TestBed } from '@angular/core/testing';
import { MotionService } from './motion.service';

describe('MotionService', () => {
  let listener: (event: { matches: boolean }) => void;

  const setup = (reducedBySystem: boolean) => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: reducedBySystem,
      addEventListener: (_type: string, callback: typeof listener) => (listener = callback),
    } as unknown as MediaQueryList);
    const service = TestBed.inject(MotionService);
    TestBed.tick();
    return service;
  };
  const isPausedInStyles = () => document.documentElement.hasAttribute('data-motion-paused');

  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('follows the system setting', () => {
    const service = setup(true);
    expect(window.matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
    expect(service.isReduced()).toBe(true);
    expect(service.isReducedBySystem()).toBe(true);

    listener({ matches: false });
    expect(service.isReduced()).toBe(false);
  });

  it('can be paused, which the styles and the next visit know about', () => {
    const service = setup(false);
    expect(isPausedInStyles()).toBe(false);

    service.togglePaused();
    TestBed.tick();
    expect(service.isReduced()).toBe(true);
    expect(service.isReducedBySystem()).toBe(false);
    expect(isPausedInStyles()).toBe(true);

    TestBed.resetTestingModule();
    const next = setup(false);
    expect(next.isPaused()).toBe(true);
    next.togglePaused();
    TestBed.tick();
    expect(next.isReduced()).toBe(false);
    expect(isPausedInStyles()).toBe(false);
  });
});
