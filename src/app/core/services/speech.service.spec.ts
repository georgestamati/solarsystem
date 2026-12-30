import { TestBed } from '@angular/core/testing';
import { SpeechService } from './speech.service';

interface FakeUtterance {
  text: string;
  onend?: () => void;
  onerror?: () => void;
}

describe('SpeechService', () => {
  const synthesis = { speak: jest.fn((_utterance: FakeUtterance) => undefined), cancel: jest.fn() };
  let service: SpeechService;

  beforeEach(() => {
    jest.clearAllMocks();
    Object.assign(window, {
      speechSynthesis: synthesis,
      SpeechSynthesisUtterance: jest.fn(function (this: FakeUtterance, text: string) {
        this.text = text;
      }),
    });
    service = TestBed.inject(SpeechService);
  });

  const utterance = (index: number) => synthesis.speak.mock.calls[index]![0];

  it('speaks a text and knows when it is done', () => {
    service.speak('Hello');
    expect(utterance(0).text).toBe('Hello');
    expect(service.isSpeaking()).toBe(true);
    utterance(0).onend!();
    expect(service.isSpeaking()).toBe(false);
  });

  it('speaks a long text sentence by sentence', () => {
    service.speak('It is 1.5 times larger. Is it? Yes ');
    expect(synthesis.speak.mock.calls.map(([{ text }]) => text)).toEqual([
      'It is 1.5 times larger.',
      'Is it?',
      'Yes',
    ]);
    utterance(2).onend!();
    expect(service.isSpeaking()).toBe(false);
  });

  it('drops the rest of the text when a sentence fails', () => {
    service.speak('One. Two.');
    synthesis.cancel.mockClear();
    utterance(0).onerror!();
    expect(synthesis.cancel).toHaveBeenCalledTimes(1);
    expect(service.isSpeaking()).toBe(false);
  });

  it('replaces the current text instead of queueing the next one', () => {
    service.speak('One');
    service.speak('Two');
    expect(synthesis.cancel).toHaveBeenCalledTimes(2);

    utterance(0).onerror!(); // the cancelled text reports back late
    expect(service.isSpeaking()).toBe(true);
  });

  it('stops', () => {
    service.speak('Hello');
    service.stop();
    expect(service.isSpeaking()).toBe(false);
    expect(synthesis.cancel).toHaveBeenCalledTimes(2);
  });

  it('does nothing where speech is not supported', () => {
    Object.assign(window, { speechSynthesis: undefined });
    TestBed.resetTestingModule();
    service = TestBed.inject(SpeechService);
    expect(service.isSupported).toBe(false);
    service.speak('Hello');
    service.stop();
    expect(service.isSpeaking()).toBe(false);
  });
});
