import { toScale } from './scale';

describe('toScale', () => {
  it('draws the largest body at the full size and the others in proportion', () => {
    expect(toScale(100, 100, 120)).toBe(120);
    expect(toScale(25, 100, 120)).toBe(30);
  });

  it('keeps tiny bodies visible', () => {
    expect(toScale(12_756, 1_392_700, 120)).toBe(2);
  });
});
