import { TestBed } from '@angular/core/testing';
import { providePlanets } from '../../../../testing/planets';
import { SizeComparison } from './size-comparison';

const render = (planetName: string, diameterKm: number) => {
  const fixture = TestBed.createComponent(SizeComparison);
  fixture.componentRef.setInput('planetName', planetName);
  fixture.componentRef.setInput('diameterKm', diameterKm);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return {
    text: host.textContent,
    sizes: [...host.querySelectorAll<HTMLElement>('.disc')].map((disc) =>
      disc.style.getPropertyValue('--size'),
    ),
  };
};

describe('SizeComparison', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [providePlanets([{ name: 'earth', diameterKm: 12_756 }])],
    });
  });

  it('draws a larger planet at full size and Earth in proportion', () => {
    const { sizes, text } = render('jupiter', 142_984);
    expect(sizes).toEqual(['9', '96']);
    expect(text).toContain('11.2× as wide as Earth');
    expect(text).toContain('142,984 km');
  });

  it('marks a body that would be hard to see', () => {
    const fixture = TestBed.createComponent(SizeComparison);
    const tiny = (planetName: string, diameterKm: number) => {
      fixture.componentRef.setInput('planetName', planetName);
      fixture.componentRef.setInput('diameterKm', diameterKm);
      fixture.detectChanges();
      return (fixture.nativeElement as HTMLElement).querySelectorAll('.disc--tiny').length;
    };
    expect(tiny('sun', 1_391_400)).toBe(1);
    expect(tiny('jupiter', 142_984)).toBe(0);
  });

  it('draws Earth at full size next to a smaller planet', () => {
    const { sizes, text } = render('mars', 6_792);
    expect(sizes).toEqual(['96', '51']);
    expect(text).toContain('53% as wide as Earth');
  });
});
