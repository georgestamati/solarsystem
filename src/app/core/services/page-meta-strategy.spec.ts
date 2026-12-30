import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, TitleStrategy } from '@angular/router';
import { routes } from '../../app.routes';
import { PageMetaStrategy } from './page-meta-strategy';

@Component({ template: '' })
class EmptyPage {}

describe('PageMetaStrategy', () => {
  const content = (selector: string) =>
    document.head.querySelector<HTMLMetaElement>(`meta[${selector}]`)?.content;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        // The real pages would only slow this down.
        provideRouter(
          routes.map((route) => ({ ...route, loadComponent: () => Promise.resolve(EmptyPage) })),
        ),
        { provide: TitleStrategy, useExisting: PageMetaStrategy },
      ],
    });
  });

  it.each([
    ['/mars', 'Mars – Solar System', 'Mars'],
    ['/compare', 'Compare planets – Solar System', 'side by side'],
    ['/pluto', 'Page not found – Solar System', 'does not exist'],
  ])('describes %s', async (url, title, words) => {
    await TestBed.inject(Router).navigateByUrl(url);
    expect(document.title).toBe(title);
    expect(content('property="og:title"')).toBe(title);
    expect(content('name=robots')).toBe(url === '/pluto' ? 'noindex' : undefined);
    expect(content('name=description')).toContain(words);
    expect(content('property="og:description"')).toBe(content('name=description'));
  });

  it('lists pages again after a mistyped address', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/pluto');
    expect(content('name=robots')).toBe('noindex');
    await router.navigateByUrl('/mars');
    expect(content('name=robots')).toBeUndefined();
  });
});
