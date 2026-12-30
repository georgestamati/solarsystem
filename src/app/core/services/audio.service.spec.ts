import { TestBed } from '@angular/core/testing';
import { AudioService } from './audio.service';

describe('AudioService', () => {
  const ramp = () => ({ setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
  const oscillator = { frequency: ramp(), connect: vi.fn(), start: vi.fn(), stop: vi.fn() };
  const context = {
    state: 'running',
    currentTime: 0,
    destination: {},
    resume: vi.fn().mockResolvedValue(undefined),
    createOscillator: () => oscillator,
    createGain: () => ({ gain: ramp(), connect: vi.fn() }),
  };
  const AudioContextMock = vi.fn(function () {
    return context;
  });

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    context.state = 'running';
    Object.assign(window, { AudioContext: AudioContextMock });
  });

  it('plays a click, reusing one audio context', () => {
    const service = TestBed.inject(AudioService);
    expect(AudioContextMock).not.toHaveBeenCalled();
    service.playClick();
    service.playClick();
    expect(oscillator.start).toHaveBeenCalledTimes(2);
    expect(AudioContextMock).toHaveBeenCalledTimes(1);
    expect(context.resume).not.toHaveBeenCalled();
  });

  it('wakes a suspended audio context', () => {
    context.state = 'suspended';
    TestBed.inject(AudioService).playClick();
    expect(context.resume).toHaveBeenCalled();
  });

  it('is silent while muted, and remembers that', () => {
    const service = TestBed.inject(AudioService);
    service.toggleMute();
    service.playClick();
    expect(oscillator.start).not.toHaveBeenCalled();
    expect(localStorage.getItem('audio-muted')).toBe('true');

    TestBed.resetTestingModule();
    const nextVisit = TestBed.inject(AudioService);
    expect(nextVisit.isMuted()).toBe(true);
    nextVisit.toggleMute();
    expect(nextVisit.isMuted()).toBe(false);
  });

  it('does nothing where Web Audio is missing', () => {
    Object.assign(window, { AudioContext: undefined });
    expect(() => TestBed.inject(AudioService).playClick()).not.toThrow();
  });
});
