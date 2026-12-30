import { isPlatformServer } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';

/**
 * Whether the build is writing the page as HTML. What a browser supports is unknown then.
 * Assuming that it can do everything keeps buttons from appearing late and moving others.
 */
export const isPrerendering = (): boolean => isPlatformServer(inject(PLATFORM_ID));
