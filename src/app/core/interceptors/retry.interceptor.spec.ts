import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { retryInterceptor } from './retry.interceptor';

describe('retryInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  const next = jest.fn();
  const error = jest.fn();

  beforeEach(() => {
    jest.useFakeTimers();
    next.mockReset();
    error.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([retryInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    backend.verify();
    jest.useRealTimers();
  });

  const fail = (status: number) =>
    backend.expectOne('/x').flush('', { status, statusText: 'Failed' });

  it('recovers from a transient server error', () => {
    http.get('/x').subscribe({ next, error });
    fail(503);
    jest.advanceTimersByTime(500);
    backend.expectOne('/x').flush('ok');

    expect(next).toHaveBeenCalledWith('ok');
    expect(error).not.toHaveBeenCalled();
  });

  it('gives up after two retries', () => {
    http.get('/x').subscribe({ next, error });
    fail(503);
    jest.advanceTimersByTime(500);
    fail(503);
    jest.advanceTimersByTime(1000);
    fail(503);

    expect(error).toHaveBeenCalledTimes(1);
  });

  it('does not retry client errors', () => {
    http.get('/x').subscribe({ next, error });
    fail(404);
    expect(error).toHaveBeenCalledTimes(1);
  });

  it('does not retry requests that are not GET', () => {
    http.post('/x', null).subscribe({ next, error });
    fail(503);
    expect(error).toHaveBeenCalledTimes(1);
  });
});
