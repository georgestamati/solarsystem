import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { MotionService } from '../../../core/services/motion.service';
import { FactsCarouselComponent } from './facts-carousel.component';

describe('FactsCarouselComponent', () => {
  let fixture: ComponentFixture<FactsCarouselComponent>;
  let host: HTMLElement;

  const setup = ({ facts = ['one', 'two', 'three'], reducedMotion = false } = {}) => {
    TestBed.configureTestingModule({
      providers: [{ provide: MotionService, useValue: { isReduced: signal(reducedMotion) } }],
    });
    fixture = TestBed.createComponent(FactsCarouselComponent);
    fixture.componentRef.setInput('facts', facts);
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  };
  const text = () => host.querySelector('p');
  const wait = (ms: number) => {
    jest.advanceTimersByTime(ms);
    fixture.detectChanges();
  };
  const click = (label: string) => {
    host.querySelector<HTMLElement>(`[aria-label="${label}"]`)!.click();
    fixture.detectChanges();
  };
  const trigger = (type: string) => {
    host.querySelector('section')!.dispatchEvent(new Event(type));
    fixture.detectChanges();
  };

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('renders nothing without facts, and no controls for a single one', () => {
    setup({ facts: [] });
    expect(host.querySelector('section')).toBeNull();
    fixture.componentRef.setInput('facts', ['only']);
    fixture.detectChanges();
    expect(text()?.textContent).toBe('only');
    expect(host.querySelector('button')).toBeNull();
  });

  it('steps through the facts, wrapping around', () => {
    setup();
    click('Previous fact');
    expect(text()?.textContent).toBe('three');
    click('Next fact');
    expect(text()?.textContent).toBe('one');
  });

  it('rotates every five seconds, silently for screen readers', () => {
    setup();
    expect(text()?.getAttribute('aria-live')).toBe('off');
    wait(5000);
    expect(text()?.textContent).toBe('two');
    wait(5000);
    expect(text()?.textContent).toBe('three');
  });

  it('gives a fact the full time after a manual change', () => {
    setup();
    wait(4000);
    click('Next fact');
    wait(4000);
    expect(text()?.textContent).toBe('two');
  });

  it.each([
    ['mouseenter', 'mouseleave'],
    ['focusin', 'focusout'],
  ])('waits between %s and %s', (enter, leave) => {
    setup();
    trigger(enter);
    wait(20_000);
    expect(text()?.textContent).toBe('one');
    expect(text()?.getAttribute('aria-live')).toBe('polite');
    trigger(leave);
    wait(5000);
    expect(text()?.textContent).toBe('two');
  });

  it('can be paused and resumed', () => {
    setup();
    click('Pause');
    wait(20_000);
    expect(text()?.textContent).toBe('one');
    click('Play');
    wait(5000);
    expect(text()?.textContent).toBe('two');
  });

  it('starts paused for users who prefer less motion', () => {
    setup({ reducedMotion: true });
    wait(20_000);
    expect(text()?.textContent).toBe('one');
  });

  it('starts over with the facts of another planet', () => {
    setup();
    click('Next fact');
    fixture.componentRef.setInput('facts', ['four', 'five']);
    fixture.detectChanges();
    expect(text()?.textContent).toBe('four');
  });
});
