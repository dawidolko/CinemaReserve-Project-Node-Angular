/* Registration does not exist in the public demo, so its address leads to the login page with the one-click button. */
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Demo } from '../services/demo';

export const notInDemoGuard: CanActivateFn = () =>
  inject(Demo).enabled() ? inject(Router).createUrlTree(['/login']) : true;
