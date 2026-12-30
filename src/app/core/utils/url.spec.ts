import { urlPath } from './url';

describe('urlPath', () => {
  it.each([
    ['/mars', 'mars'],
    ['/mars?from=/mail', 'mars'],
    ['/mars#top?', 'mars'],
    ['/', ''],
  ])('finds the path of %s', (url, path) => {
    expect(urlPath(url)).toBe(path);
  });
});
