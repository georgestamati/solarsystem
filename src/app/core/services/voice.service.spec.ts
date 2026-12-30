import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SpeechService } from './speech.service';
import { providePlanets } from './testing';
import { type VoiceCommand, VoiceService } from './voice.service';

class FakeRecognition {
  start = jest.fn();
  stop = jest.fn();
  onresult?: (event: unknown) => void;
  onerror?: (event: { error: string }) => void;
  onend?: () => void;
}

describe('VoiceService', () => {
  let recognition: FakeRecognition;
  let commands: VoiceCommand[];
  const isSpeaking = signal(false);

  const setup = (supported = true) => {
    recognition = new FakeRecognition();
    Object.assign(window, {
      webkitSpeechRecognition: supported ? jest.fn(() => recognition) : undefined,
    });
    TestBed.configureTestingModule({
      providers: [
        providePlanets([{ name: 'sun' }, { name: 'mars' }]),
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

  beforeEach(() => {
    isSpeaking.set(false);
  });

  it('does not use the microphone until it is switched on', () => {
    const service = setup();
    expect(recognition.start).not.toHaveBeenCalled();

    service.toggle();
    expect(recognition.start).toHaveBeenCalledTimes(1);
    expect(service.isListening()).toBe(true);

    service.toggle();
    expect(recognition.stop).toHaveBeenCalledTimes(1);
    expect(service.isListening()).toBe(false);
  });

  it('keeps listening after a pause, until it is switched off', () => {
    const service = setup();
    service.toggle();
    recognition.onerror!({ error: 'no-speech' });
    recognition.onend!();
    expect(recognition.start).toHaveBeenCalledTimes(2);

    service.toggle();
    recognition.onend!();
    expect(recognition.start).toHaveBeenCalledTimes(2);
  });

  it('switches off when the microphone is refused', () => {
    const service = setup();
    service.toggle();
    recognition.onerror!({ error: 'not-allowed' });
    recognition.onend!();
    expect(service.isListening()).toBe(false);
    expect(recognition.start).toHaveBeenCalledTimes(1);
  });

  it('survives being switched on while it is still stopping', () => {
    const service = setup();
    recognition.start.mockImplementationOnce(() => {
      throw new Error('already started');
    });
    service.toggle();
    expect(service.isListening()).toBe(true);
    recognition.onend!();
    expect(recognition.start).toHaveBeenCalledTimes(2);
  });

  it.each<[string, VoiceCommand]>([
    ['Show the Profile', { type: 'tab', tab: 'profile' }],
    ['introduction', { type: 'tab', tab: 'intro' }],
    ['description', { type: 'tab', tab: 'description' }],
    ['open gallery', { type: 'gallery' }],
    ['go back', { type: 'home' }],
    ['go to Mars', { type: 'navigate', planet: 'mars' }],
    ['sun', { type: 'navigate', planet: 'sun' }],
  ])('understands "%s"', (transcript, command) => {
    setup();
    say(transcript);
    expect(commands).toEqual([command]);
  });

  it('ignores anything else, including names inside other words', () => {
    setup();
    say('hello there');
    say('see you on sunday');
    expect(commands).toEqual([]);
  });

  it('ignores the text that the app itself is reading aloud', () => {
    setup();
    isSpeaking.set(true);
    say('mars');
    expect(commands).toEqual([]);
  });

  it('is unavailable where the browser does not support it', () => {
    const service = setup(false);
    expect(service.isSupported).toBe(false);
    service.toggle();
    expect(service.isListening()).toBe(false);
  });
});
