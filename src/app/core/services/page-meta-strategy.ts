import { inject, Service } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { type Data, type RouterStateSnapshot, TitleStrategy } from '@angular/router';

/**
 * Describes each page to search engines and link previews: the title of the route, and
 * its `data.description`. Those with `data.noIndex` stay out of search results.
 */
@Service()
export class PageMetaStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const title = this.buildTitle(snapshot) ?? 'Solar System';
    this.title.setTitle(title);
    this.meta.updateTag({ property: 'og:title', content: title });

    const { description, noIndex }: Data = snapshot.root.firstChild?.data ?? {};
    if (noIndex) {
      this.meta.updateTag({ name: 'robots', content: 'noindex' });
    } else {
      this.meta.removeTag('name=robots');
    }
    if (typeof description === 'string') {
      this.meta.updateTag({ name: 'description', content: description });
      this.meta.updateTag({ property: 'og:description', content: description });
    }
  }
}
