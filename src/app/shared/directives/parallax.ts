import { afterNextRender, Directive, DestroyRef, ElementRef, inject } from '@angular/core';
import { MotionService } from '../../core/services/motion.service';

/** Exposes the pointer position as the angles `--parallax-x` and `--parallax-z`. */
@Directive({
  selector: '[appParallax]',
})
export class Parallax {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    const destroyRef = inject(DestroyRef);

    const motion = inject(MotionService);
    let frame = 0;

    const onMouseMove = (e: MouseEvent): void => {
      if (motion.isReduced()) {
        return;
      }
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const x = (e.clientX / window.innerWidth - 0.5) * 6;
        const y = (e.clientY / window.innerHeight - 0.5) * 4;
        const { style } = this.el.nativeElement;
        style.setProperty('--parallax-x', `${y}deg`);
        style.setProperty('--parallax-z', `${x}deg`);
      });
    };

    afterNextRender(() => {
      window.addEventListener('mousemove', onMouseMove, { passive: true });
      destroyRef.onDestroy(() => {
        cancelAnimationFrame(frame);
        window.removeEventListener('mousemove', onMouseMove);
      });
    });
  }
}
