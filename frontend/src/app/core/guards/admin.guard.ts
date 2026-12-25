/* The panel is for administrators, and in the demo for visitors who asked to look at it. The API checks it again. */
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth';

export const adminGuard: CanActivateFn = () => inject(Auth).panel() || inject(Router).createUrlTree(['/login']);
