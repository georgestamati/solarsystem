import { nextAlignments } from './alignments';

describe('nextAlignments', () => {
  const alignments = nextAlignments(new Date('2027-01-01T00:00Z'), 14);

  // As published by the National Astronomical Observatory of Japan
  it.each([
    ['jupiter', '2027-02-11T01:29Z'],
    ['mercury', '2027-02-18'],
    ['mars', '2027-02-19T16:51Z'],
    ['neptune', '2027-09-28T22:19Z'],
    ['saturn', '2027-10-18T08:36Z'],
    ['mercury', '2027-10-19'],
    ['uranus', '2027-11-30T09:22Z'],
  ])('finds the one of %s on %s', (planet, published) => {
    const errors = alignments
      .filter((alignment) => alignment.planet === planet)
      .map(({ time }) => Math.abs(time.getTime() - new Date(published).getTime()) / 3_600_000);
    expect(Math.min(...errors)).toBeLessThan(published.includes('T') ? 12 : 30);
  });

  it('is in the order of time, starts from the given day and says which ones pass the Sun', () => {
    const times = alignments.map(({ time }) => time.getTime());
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(times[0]).toBeGreaterThanOrEqual(Date.UTC(2027, 0, 1));
    expect(alignments).toHaveLength(14);
    for (const { planet, isInner } of alignments) {
      expect(isInner).toBe(['mercury', 'venus'].includes(planet));
    }
  });

  it('misses none: they come back after each synodic period', () => {
    const days = nextAlignments(new Date('2000-01-01T00:00Z'), 300)
      .filter(({ planet }) => planet === 'mercury')
      .map(({ time }) => time.getTime() / 86_400_000);
    const gaps = days.slice(1).map((day, i) => day - days[i]!);
    expect(gaps.length).toBeGreaterThan(50);
    expect(Math.min(...gaps)).toBeGreaterThan(100);
    expect(Math.max(...gaps)).toBeLessThan(135);
  });
});
