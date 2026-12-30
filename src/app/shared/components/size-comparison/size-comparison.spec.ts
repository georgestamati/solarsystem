import { TestBed } from '@angular/core/testing';
import { SizeComparison } from './size-comparison';

const render = (planetName: string, diameterKm: number) => {
  const fixture = TestBed.createComponent(SizeComparison);
  fixture.componentRef.setInput('planetName', planetName);
  fixture.componentRef.setInput('diameterKm', diameterKm);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return {
    text: host.textContent,
    sizes: [...host.querySelectorAll<HTMLElement>('.size__disc')].map((disc) => disc.style.width),
  };
};

describe('SizeComparison', () => {
  it('draws a larger planet at full size and Earth in proportion', () => {
    const { sizes, text } = render('jupiter', 142_984);
    expect(sizes).toEqual(['9px', '96px']);
    expect(text).toContain('11.2× as wide as Earth');
    expect(text).toContain('142,984 km');
  });

  it('draws Earth at full size next to a smaller planet', () => {
    const { sizes, text } = render('mars', 6_792);
    expect(sizes).toEqual(['96px', '51px']);
    expect(text).toContain('53% as wide as Earth');
  });
});
