import { PageTransitionService } from './page-transition.service';

describe('PageTransitionService', () => {
  it('skips the animation between two pages, if there is one', () => {
    const service = new PageTransitionService();
    expect(() => service.skip()).not.toThrow();

    const skipTransition = vi.fn();
    service.start({ skipTransition } as unknown as ViewTransition);
    service.skip();
    expect(skipTransition).toHaveBeenCalledTimes(1);
  });
});
