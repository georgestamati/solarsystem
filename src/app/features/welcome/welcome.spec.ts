import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Welcome } from './welcome';

describe('Welcome', () => {
  let fixture: ComponentFixture<Welcome>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Welcome],
      providers: [provideRouter([])],
    });
    fixture = TestBed.createComponent(Welcome);
    fixture.detectChanges();
  });

  it('leads to the galaxy', () => {
    const link = (fixture.nativeElement as HTMLElement).querySelector('a');
    expect(link?.getAttribute('href')).toBe('/galaxy');
  });
});
