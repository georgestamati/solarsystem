import { TestBed } from '@angular/core/testing';
import { MotionService } from './motion.service';

describe('MotionService', () => {
  it('follows the system setting', () => {
    let listener: (event: { matches: boolean }) => void = jest.fn();
    window.matchMedia = jest.fn().mockReturnValue({
      matches: true,
      addEventListener: (_type: string, callback: typeof listener) => (listener = callback),
    });

    const service = TestBed.inject(MotionService);
    expect(window.matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
    expect(service.isReduced()).toBe(true);

    listener({ matches: false });
    expect(service.isReduced()).toBe(false);
  });
});
