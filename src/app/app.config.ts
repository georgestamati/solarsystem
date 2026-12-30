import {
  type ApplicationConfig,
  inject,
  isDevMode,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  provideRouter,
  TitleStrategy,
  withComponentInputBinding,
  withViewTransitions,
} from '@angular/router';
import { provideClientHydration, withNoIncrementalHydration } from '@angular/platform-browser';
import { MAT_RIPPLE_GLOBAL_OPTIONS, type RippleGlobalOptions } from '@angular/material/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideServiceWorker } from '@angular/service-worker';
import { provideIcons } from './core/icons/icons';
import { routes } from './app.routes';
import { PageMetaStrategy } from './core/services/page-meta-strategy';
import { PageTransitionService } from './core/services/page-transition.service';
import { retryInterceptor } from './core/interceptors/retry-interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Without the incremental kind, which needs an inline script that the CSP would block.
    provideClientHydration(withNoIncrementalHydration()),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: ({ transition }) =>
          inject(PageTransitionService).start(transition),
      }),
    ),
    provideIcons(),
    {
      provide: MAT_RIPPLE_GLOBAL_OPTIONS,
      useValue: { disabled: true } satisfies RippleGlobalOptions,
    },
    { provide: TitleStrategy, useExisting: PageMetaStrategy },
    provideHttpClient(withInterceptors([retryInterceptor])),
    // The options class is abstract and only describes this object, so there is nothing to instantiate.
    // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment
    provideServiceWorker('ngsw-worker.js', { enabled: !isDevMode() }),
  ],
};
