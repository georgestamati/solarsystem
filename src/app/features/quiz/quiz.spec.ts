import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { providePlanets } from '../../../testing/planets';
import { Quiz } from './quiz';

const NAMES = ['mercury', 'venus', 'earth', 'mars', 'jupiter'];
const FIXTURES = NAMES.map((name, i) => ({
  name,
  diameterKm: i + 1,
  distanceKm: i + 1,
  orbitDays: i + 1,
  rotationHours: i + 1,
  moonCount: i + 1,
  gravity: i + 1,
  ...(name === 'mars' && { moons: ['phobos', 'deimos', 'a', 'b'].map((moon) => ({ name: moon })) }),
}));

describe('Quiz', () => {
  let fixture: ComponentFixture<Quiz>;
  let host: HTMLElement;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [providePlanets([{ name: 'sun', companions: [] }, ...FIXTURES])],
    });
    fixture = TestBed.createComponent(Quiz);
    fixture.detectChanges();
    TestBed.tick();
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
    document.body.appendChild(host);
  });
  afterEach(() => host.remove());

  const click = (label: string) => {
    [...host.querySelectorAll('button')].find((b) => b.textContent.includes(label))!.click();
    fixture.detectChanges();
    TestBed.tick();
  };
  const options = () => [...host.querySelectorAll<HTMLElement>('.quiz__option')];
  const rightOne = () => host.querySelector<HTMLElement>('.quiz__option--right');
  const text = () => host.textContent.replace(/\s+/g, ' ');
  /** The fixtures grow outwards, so the answers follow from the question. */
  const answerTo = (question: string) => {
    const names = options().map((option) => option.textContent.trim().toLowerCase());
    const ranked = NAMES.filter((name) => names.includes(name));
    if (question.includes('the moon')) {
      return 'mars';
    }
    return /closest|fastest/.test(question) ? ranked[0]! : ranked.at(-1)!;
  };
  const play = (rightAnswers: number) => {
    for (let i = 0; i < 10; i++) {
      const answer = answerTo(host.querySelector('h2')!.textContent);
      const option = options().find((o) => {
        const isAnswer = o.textContent.trim().toLowerCase() === answer;
        return i < rightAnswers ? isAnswer : !isAnswer;
      })!;
      option.click();
      fixture.detectChanges();
      click(i < 9 ? 'Next question' : 'See the result');
    }
  };

  it('starts on demand, with the focus on the question', () => {
    expect(options()).toHaveLength(0);
    click('Start');
    expect(text()).toContain('Question 1 of 10');
    expect(options()).toHaveLength(4);
    expect(document.activeElement).toBe(host.querySelector('h2'));
  });

  it('says whether an answer is right, and counts only the first one', () => {
    click('Start');
    const answer = answerTo(host.querySelector('h2')!.textContent);
    const wrong = options().find((o) => o.textContent.trim().toLowerCase() !== answer)!;
    expect(rightOne()).toBeNull();
    wrong.click();
    fixture.detectChanges();
    expect(host.querySelector('[role=status]')?.textContent).toContain('Not quite');
    expect(wrong.classList).toContain('quiz__option--wrong');
    expect(rightOne()?.textContent.toLowerCase()).toContain(answer);

    rightOne()!.click();
    fixture.detectChanges();
    expect(text()).toContain('Score 0');
    expect(host.querySelector('[role=status]')?.textContent).toContain('Not quite');
  });

  it('goes on by one question, even on a double click', () => {
    click('Start');
    options()[0]!.click();
    fixture.detectChanges();
    const next = [...host.querySelectorAll('button')].at(-1)!;
    next.click();
    next.click();
    fixture.detectChanges();
    expect(text()).toContain('Question 2 of 10');
  });

  it('shows the result, remembers the best one and starts over', () => {
    click('Start');
    play(7);
    expect(text()).toContain('You got 7 of 10 right');
    expect(text()).toContain('best result so far: 7 of 10');

    click('Play again');
    expect(text()).toContain('Question 1 of 10 · Score 0');
    play(3);
    expect(text()).toContain('You got 3 of 10 right');
    expect(text()).toContain('best result so far: 7 of 10');
    expect(document.activeElement).toBe(host.querySelector('h2'));
  });
});
