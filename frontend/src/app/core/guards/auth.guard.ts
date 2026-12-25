/* Sends a guest to the login page and remembers where they wanted to go. */
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth';

export const authGuard: CanActivateFn = (_, state) =>
  inject(Auth).signedIn() || inject(Router).createUrlTree(['/login'], { queryParams: { next: state.url } });
