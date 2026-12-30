import {
  type ApplicationConfig,
  inject,
  isDevMode,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding, withViewTransitions } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';
import { PageTransitionService } from './core/services/page-transition.service';
import { retryInterceptor } from './core/interceptors/retry-interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: ({ transition }) =>
          inject(PageTransitionService).start(transition),
      }),
    ),
    provideHttpClient(withInterceptors([retryInterceptor])),
    // The options class is abstract and only describes this object, so there is nothing to instantiate.
    // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment
    provideServiceWorker('ngsw-worker.js', { enabled: !isDevMode() }),
  ],
};
