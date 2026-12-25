/* Registration does not exist in the public demo, so its address leads to the login page with the one-click button. */
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { DemoService } from '../services/demo.service';

export const notInDemoGuard: CanActivateFn = () =>
  inject(DemoService).enabled() ? inject(Router).createUrlTree(['/login']) : true;
