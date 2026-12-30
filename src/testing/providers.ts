import { type EnvironmentProviders } from '@angular/core';
import { provideIcons } from '../app/core/icons/icons';

/** For every test, as in the app. */
const providers: EnvironmentProviders[] = [provideIcons()];

export default providers;
