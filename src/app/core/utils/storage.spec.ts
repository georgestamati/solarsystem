import { readPreference, writePreference } from './storage';

describe('preferences', () => {
  afterEach(() => jest.restoreAllMocks());

  it('are remembered', () => {
    writePreference('colour', 'blue');
    expect(readPreference('colour')).toBe('blue');
    expect(readPreference('shape')).toBeNull();
  });

  it('are optional: blocked storage is not an error', () => {
    const blocked = () => {
      throw new DOMException('denied', 'SecurityError');
    };
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    expect(() => writePreference('colour', 'red')).not.toThrow();
    expect(readPreference('colour')).toBeNull();
  });
});
