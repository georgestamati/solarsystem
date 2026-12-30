import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PlanetDataService } from '../../../core/services/planet-data.service';
import { LoadErrorComponent } from './load-error.component';

describe('LoadErrorComponent', () => {
  const setup = (error?: Error) => {
    const data = { error: signal(error), reload: jest.fn() };
    TestBed.configureTestingModule({ providers: [{ provide: PlanetDataService, useValue: data }] });
    const fixture = TestBed.createComponent(LoadErrorComponent);
    fixture.detectChanges();
    return { data, host: fixture.nativeElement as HTMLElement };
  };

  it('renders nothing while there is no error', () => {
    expect(setup().host.querySelector('[role=alert]')).toBeNull();
  });

  it('announces the failure and reloads on demand', () => {
    const { data, host } = setup(new Error('offline'));
    expect(host.querySelector('[role=alert]')).not.toBeNull();
    host.querySelector('button')!.click();
    expect(data.reload).toHaveBeenCalled();
  });
});
