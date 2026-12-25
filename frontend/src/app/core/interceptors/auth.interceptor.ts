/* Adds the token to every request, and signs the visitor out when the API no longer accepts it. */
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injector, inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { Auth } from '../services/auth';
import { recall } from '../services/storage';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = recall('token', '');
  if (!token) return next(req);

  const injector = inject(Injector);
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !req.url.endsWith('/login')) injector.get(Auth).logout('/login');
      return throwError(() => error);
    }),
  );
};
