import { type Mock } from 'vitest';
import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FullscreenService } from './fullscreen.service';

describe('FullscreenService', () => {
  const root = document.documentElement;
  let service: FullscreenService;
  let doc: {
    fullscreenEnabled: boolean;
    fullscreenElement: Element | null;
    documentElement: { requestFullscreen: Mock };
    exitFullscreen: Mock;
    addEventListener: Mock<(type: string, listener: () => void) => void>;
  };

  beforeEach(() => {
    doc = {
      fullscreenEnabled: true,
      fullscreenElement: null,
      documentElement: { requestFullscreen: vi.fn().mockResolvedValue(undefined) },
      exitFullscreen: vi.fn().mockResolvedValue(undefined),
      addEventListener: vi.fn(),
    };
    TestBed.configureTestingModule({ providers: [{ provide: DOCUMENT, useValue: doc }] });
    service = TestBed.inject(FullscreenService);
  });

  const browserSwitchesTo = (element: Element | null) => {
    doc.fullscreenElement = element;
    const [event, listener] = doc.addEventListener.mock.calls[0]!;
    expect(event).toBe('fullscreenchange');
    listener();
  };

  it('enters and leaves fullscreen', () => {
    service.toggle();
    expect(doc.documentElement.requestFullscreen).toHaveBeenCalledTimes(1);

    browserSwitchesTo(root);
    service.toggle();
    expect(doc.exitFullscreen).toHaveBeenCalledTimes(1);
  });

  it('follows the browser, which can also leave fullscreen by itself', () => {
    browserSwitchesTo(root);
    expect(service.isFullscreen()).toBe(true);
    browserSwitchesTo(null);
    expect(service.isFullscreen()).toBe(false);
  });

  it('is unavailable where the browser does not support it, as on iPhones', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: DOCUMENT, useValue: { documentElement: {}, addEventListener: vi.fn() } },
      ],
    });
    service = TestBed.inject(FullscreenService);
    expect(service.isSupported).toBe(false);
    expect(service.isFullscreen()).toBe(false);
    expect(() => service.toggle()).not.toThrow();
  });

  it('stays out of fullscreen when the request is refused', async () => {
    doc.documentElement.requestFullscreen.mockRejectedValue(new Error('refused'));
    service.toggle();
    await Promise.resolve();
    expect(service.isFullscreen()).toBe(false);
  });
});
