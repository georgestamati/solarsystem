import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { SpeechService } from './speech.service';
import { type VoiceCommand, VoiceService } from './voice.service';

class FakeRecognition {
  start = vi.fn();
  abort = vi.fn();
  onresult?: (event: unknown) => void;
  onerror?: (event: { error: string }) => void;
  onend?: () => void;
}

describe('VoiceService', () => {
  let recognition: FakeRecognition;
  let commands: VoiceCommand[];
  const isSpeaking = signal(false);
  const navigateByUrl = vi.fn();
  const router = { url: '/saturn', navigateByUrl };

  const setup = (supported = true) => {
    recognition = new FakeRecognition();
    Object.assign(window, {
      webkitSpeechRecognition: supported
        ? vi.fn(function () {
            return recognition;
          })
        : undefined,
    });
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: router },
        { provide: SpeechService, useValue: { isSpeaking } },
      ],
    });
    const service = TestBed.inject(VoiceService);
    commands = [];
    service.commands$.subscribe((command) => commands.push(command));
    return service;
  };
  const say = (transcript: string) => {
    recognition.onresult!({ results: [[{ transcript }]] });
  };

  /** Lets effects run and the restart delay pass. */
  const settle = () => {
    TestBed.tick();
    vi.runAllTimers();
  };
  const listen = () => {
    const service = setup();
    service.toggle();
    settle();
    return service;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    navigateByUrl.mockReset().mockResolvedValue(true);
    isSpeaking.set(false);
  });
  afterEach(() => vi.useRealTimers());

  it('does not use the microphone until it is switched on', () => {
    const service = setup();
    settle();
    expect(recognition.start).not.toHaveBeenCalled();
    expect(recognition.abort).not.toHaveBeenCalled();

    service.toggle();
    settle();
    expect(recognition.start).toHaveBeenCalledTimes(1);
    expect(service.isListening()).toBe(true);
  });

  it('drops what it still hears once it is switched off', () => {
    const service = listen();
    service.toggle();
    say('mars');
    settle();
    expect(recognition.abort).toHaveBeenCalledTimes(1);
    expect(commands).toEqual([]);

    recognition.onerror!({ error: 'aborted' });
    recognition.onend!();
    settle();
    expect(recognition.start).toHaveBeenCalledTimes(1);
  });

  it('keeps listening after a pause', () => {
    const service = listen();
    recognition.onerror!({ error: 'no-speech' });
    recognition.onend!();
    settle();
    expect(service.isListening()).toBe(true);
    expect(recognition.start).toHaveBeenCalledTimes(2);
  });

  it.each(['not-allowed', 'aborted'])('switches off on the error "%s"', (error) => {
    const service = listen();
    recognition.onerror!({ error });
    recognition.onend!();
    settle();
    expect(service.isListening()).toBe(false);
    expect(recognition.start).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['not-allowed', 'Allow it'],
    ['audio-capture', 'none was found'],
    ['network', 'internet'],
    ['aborted', 'have stopped'],
  ])('says why it switched off on "%s", until the next try', (error, reason) => {
    const service = listen();
    recognition.onerror!({ error });
    expect(service.failure()).toContain(reason);
    service.toggle();
    expect(service.failure()).toBeUndefined();
  });

  it('notices another tab taking over, also after an abort that had nothing to end', () => {
    const service = listen();
    service.toggle();
    settle();
    service.toggle();
    settle();
    recognition.onerror!({ error: 'aborted' });
    expect(service.isListening()).toBe(false);
  });

  it('pauses while the app reads a text aloud, or it would obey its own voice', () => {
    const service = listen();
    isSpeaking.set(true);
    say('mars');
    settle();
    expect(recognition.abort).toHaveBeenCalledTimes(1);
    expect(commands).toEqual([]);

    // Reading ends before the browser has finished aborting.
    recognition.start.mockImplementationOnce(() => {
      throw new Error('already started');
    });
    isSpeaking.set(false);
    settle();
    recognition.onerror!({ error: 'aborted' });
    recognition.onend!();
    settle();
    expect(service.isListening()).toBe(true);
    expect(recognition.start).toHaveBeenCalledTimes(3);
  });

  it.each<[string, VoiceCommand]>([
    ['Show the Profile', { type: 'tab', tab: 'profile' }],
    ['introduction', { type: 'tab', tab: 'intro' }],
    ['description', { type: 'tab', tab: 'description' }],
    ['open gallery', { type: 'gallery' }],
    ['back to the gallery', { type: 'gallery' }],
  ])('understands "%s"', (transcript, command) => {
    listen();
    say(transcript);
    expect(commands).toEqual([command]);
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it.each([
    ['go back', '/galaxy'],
    ['go to Mars', '/mars'],
    ['back to Mars', '/mars'],
    ['from Mars back to the galaxy', '/galaxy'],
    ['sun', '/sun'],
  ])('goes elsewhere on "%s"', (transcript, url) => {
    listen();
    say(transcript);
    expect(navigateByUrl.mock.calls).toEqual([[url]]);
    expect(commands).toEqual([]);
  });

  it('opens the page of a planet before it shows what was asked for', async () => {
    listen();
    say('open the Mars gallery');
    expect(navigateByUrl).toHaveBeenCalledWith('/mars');
    expect(commands).toEqual([]);
    router.url = '/mars?from=mail';
    await Promise.resolve();
    expect(commands).toEqual([{ type: 'gallery' }]);
  });

  it('forgets what was asked for when the user goes elsewhere meanwhile', async () => {
    listen();
    say('open the Mars gallery');
    router.url = '/earth';
    await Promise.resolve();
    expect(commands).toEqual([]);
  });

  it('ignores anything else, including names inside other words', () => {
    listen();
    say('hello there');
    say('see you on sunday');
    say('the background of homes');
    expect(commands).toEqual([]);
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it('is unavailable where the browser does not support it', () => {
    const service = setup(false);
    expect(service.isSupported).toBe(false);
    service.toggle();
    settle();
    expect(service.isListening()).toBe(false);
  });
});
