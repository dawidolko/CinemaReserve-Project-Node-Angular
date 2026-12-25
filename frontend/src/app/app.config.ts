/* What the application starts with. The dictionary, the demo switch and the cinemas are there before the first page. */
import { APP_BASE_HREF } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, inject, provideAppInitializer, provideZoneChangeDetection } from '@angular/core';
import { TitleStrategy, provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { I18n, baseHref } from './core/i18n/i18n';
import { Cinemas } from './core/services/cinemas';
import { Demo } from './core/services/demo';
import { PageTitle } from './core/services/page-title';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    { provide: APP_BASE_HREF, useFactory: baseHref },
    { provide: TitleStrategy, useExisting: PageTitle },
    provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' })),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideAppInitializer(() => {
      const [i18n, demo, cinemas] = [inject(I18n), inject(Demo), inject(Cinemas)];
      return Promise.all([i18n.load(), demo.load(), cinemas.load()]);
    }),
  ],
};
