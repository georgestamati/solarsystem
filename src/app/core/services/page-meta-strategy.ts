import { inject, Service } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { type RouterStateSnapshot, TitleStrategy } from '@angular/router';

/**
 * Describes each page to search engines and link previews: the title of the route, and
 * its `data.description`.
 */
@Service()
export class PageMetaStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const title = this.buildTitle(snapshot) ?? 'Solar System';
    this.title.setTitle(title);
    this.meta.updateTag({ property: 'og:title', content: title });

    const description: unknown = snapshot.root.firstChild?.data['description'];
    if (typeof description === 'string') {
      this.meta.updateTag({ name: 'description', content: description });
      this.meta.updateTag({ property: 'og:description', content: description });
    }
  }
}
