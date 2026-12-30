import {
  afterNextRender,
  Component,
  computed,
  type ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { isStar, type Planet, PlanetDataService } from '../../core/services/planet-data.service';
import { readPreference, writePreference } from '../../core/utils/storage';
import { TexturePipe } from '../../shared/pipes/texture-pipe';
import { createQuiz, type Question } from './questions';

const STORAGE_KEY = 'quiz-best';

@Component({
  selector: 'app-quiz',
  imports: [MatButton, MatIcon, TexturePipe, TitleCasePipe],
  templateUrl: './quiz.html',
  styleUrl: './quiz.scss',
})
export class Quiz {
  private readonly data = inject(PlanetDataService);
  private readonly injector = inject(Injector);
  /** Whatever the user has to read next: a question or the result. */
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');

  /** The prerendered button cannot do anything yet. */
  private readonly hasStarted = signal(false);
  protected readonly isReady = computed(() => this.hasStarted() && this.data.planets().length > 0);
  protected readonly questions = signal<Question[]>([]);
  protected readonly index = signal(0);
  /** What the user has picked for the current question. */
  protected readonly picked = signal<string | undefined>(undefined);
  protected readonly score = signal(0);
  protected readonly best = signal<number | undefined>(undefined);

  protected readonly question = computed(() => this.questions()[this.index()]);
  protected readonly isFinished = computed(() => this.questions().length > 0 && !this.question());
  protected readonly isLast = computed(() => this.index() === this.questions().length - 1);

  constructor() {
    afterNextRender(() => this.hasStarted.set(true));
  }

  protected start(): void {
    const planets = this.data.planets().filter((body): body is Planet => !isStar(body));
    this.questions.set(createQuiz(planets));
    this.index.set(0);
    this.score.set(0);
    this.picked.set(undefined);
    this.focusHeading();
  }

  protected pick(name: string): void {
    // The buttons keep working, because a disabled one would lose the focus.
    if (this.picked() === undefined) {
      this.picked.set(name);
      if (name === this.question()?.answer) {
        this.score.update((score) => score + 1);
      }
    }
  }

  protected next(): void {
    if (this.picked() === undefined) {
      return; // The second half of a double click
    }
    this.picked.set(undefined);
    this.index.update((index) => index + 1);
    if (this.isFinished()) {
      this.saveBest();
    }
    this.focusHeading();
  }

  private saveBest(): void {
    const best = Math.max(this.score(), Number(readPreference(STORAGE_KEY)) || 0);
    writePreference(STORAGE_KEY, String(best));
    this.best.set(best);
  }

  /** The button that was pressed is gone, and the focus would be lost with it. */
  private focusHeading(): void {
    afterNextRender(() => this.heading()?.nativeElement.focus(), { injector: this.injector });
  }
}
