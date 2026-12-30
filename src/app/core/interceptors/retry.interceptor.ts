import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { retry, throwError, timer } from 'rxjs';

const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 500;

const isTransient = (error: unknown): boolean =>
  error instanceof HttpErrorResponse && (error.status === 0 || error.status >= 500);

/** Retries GET requests that failed because of the network or the server, never client errors. */
export const retryInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.method !== 'GET') {
    return next(req);
  }
  return next(req).pipe(
    retry({
      count: MAX_RETRIES,
      delay: (error: unknown, attempt) =>
        isTransient(error) ? timer(RETRY_DELAY_MS * attempt) : throwError(() => error),
    }),
  );
};
