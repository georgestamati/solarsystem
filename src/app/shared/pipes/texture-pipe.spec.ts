import { TexturePipe } from './texture-pipe';

describe('TexturePipe', () => {
  it('builds the background-image value', () => {
    const pipe = new TexturePipe();
    expect(pipe.transform('mars')).toBe('url("img/planets/mars.jpg")');
    expect(pipe.transform('mars', 'hd')).toBe(
      'url("img/planets/mars-hd.jpg"), url("img/planets/mars.jpg")',
    );
  });
});
