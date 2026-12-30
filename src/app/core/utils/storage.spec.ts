import { readPreference, writePreference } from './storage';

describe('preferences', () => {
  afterEach(() => vi.restoreAllMocks());

  it('are remembered', () => {
    writePreference('colour', 'blue');
    expect(readPreference('colour')).toBe('blue');
    expect(readPreference('shape')).toBeNull();
  });

  it('are optional: blocked storage is not an error', () => {
    const blocked = () => {
      throw new DOMException('denied', 'SecurityError');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    expect(() => writePreference('colour', 'red')).not.toThrow();
    expect(readPreference('colour')).toBeNull();
  });
});
