import { parseDateValue, toDateValue } from './dates';

describe('dates', () => {
  it('writes a day in the time zone of the user', () => {
    expect(toDateValue(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05');
    expect(toDateValue(new Date(2026, 11, 31, 23, 30))).toBe('2026-12-31');
  });

  it('reads a day', () => {
    const date = parseDateValue('1969-07-20', '1800-01-01', '2050-12-31');
    expect(date?.toISOString()).toBe('1969-07-20T12:00:00.000Z');
  });

  it.each([undefined, '', 'today', '2023-02-31', '2023-13-01', '1799-12-31', '2051-01-01'])(
    'refuses %s',
    (value) => {
      expect(parseDateValue(value, '1800-01-01', '2050-12-31')).toBeUndefined();
    },
  );
});
