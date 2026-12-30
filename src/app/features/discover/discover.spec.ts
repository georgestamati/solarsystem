import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { routes } from '../../app.routes';
import { Discover } from './discover';

describe('Discover', () => {
  it('leads to pages that exist', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Discover);
    fixture.detectChanges();
    const links = [...(fixture.nativeElement as HTMLElement).querySelectorAll('a')];
    expect(links.length).toBeGreaterThan(5);
    for (const link of links) {
      const path = link.getAttribute('href')!.slice(1);
      expect(routes.some((route) => route.path === path)).toBe(true);
    }
  });
});
