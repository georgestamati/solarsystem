import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MotionService } from '../../core/services/motion.service';
import { ParallaxDirective } from './parallax.directive';

@Component({
  standalone: true,
  imports: [ParallaxDirective],
  template: `<div appParallax></div>`,
})
class HostComponent {}

describe('ParallaxDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let divEl: HTMLElement;
  let mouseMoveListener: (e: MouseEvent) => void;
  const isReduced = signal(false);

  beforeEach(async () => {
    jest.spyOn(window, 'addEventListener').mockImplementation((type, handler) => {
      if (type === 'mousemove') {
        mouseMoveListener = handler as (e: MouseEvent) => void;
      }
    });
    jest.spyOn(window, 'removeEventListener').mockImplementation(() => {});

    jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 1;
    });

    await TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [{ provide: MotionService, useValue: { isReduced } }],
    }).compileComponents();

    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    divEl = fixture.debugElement.query(By.directive(ParallaxDirective)).nativeElement;
  });

  afterEach(() => jest.restoreAllMocks());

  it('should attach the directive to the host element', () => {
    expect(divEl).toBeTruthy();
  });

  it('should register a mousemove listener on window', () => {
    expect(window.addEventListener).toHaveBeenCalledWith('mousemove', expect.any(Function), {
      passive: true,
    });
  });

  it.each([
    { name: 'centre', clientX: 500, clientY: 400, x: '0deg', z: '0deg' },
    { name: 'top left', clientX: 0, clientY: 0, x: '-2deg', z: '-3deg' },
    { name: 'bottom right', clientX: 1000, clientY: 800, x: '2deg', z: '3deg' },
  ])('exposes the angles for the pointer at the $name', ({ clientX, clientY, x, z }) => {
    Object.defineProperty(window, 'innerWidth', { writable: true, value: 1000 });
    Object.defineProperty(window, 'innerHeight', { writable: true, value: 800 });

    mouseMoveListener({ clientX, clientY } as MouseEvent);

    expect(divEl.style.getPropertyValue('--parallax-x')).toBe(x);
    expect(divEl.style.getPropertyValue('--parallax-z')).toBe(z);
  });

  it('stays still for users who prefer less motion', () => {
    isReduced.set(true);
    mouseMoveListener({ clientX: 0, clientY: 0 } as MouseEvent);
    expect(divEl.style.getPropertyValue('--parallax-x')).toBe('');
  });

  it('should remove the mousemove listener on destroy', () => {
    fixture.destroy();
    expect(window.removeEventListener).toHaveBeenCalledWith('mousemove', expect.any(Function));
  });
});
