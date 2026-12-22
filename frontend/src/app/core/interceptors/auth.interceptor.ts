import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const toastService = inject(ToastService);
  const token = authService.getToken();

  const authReq = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse) {
        const isLoginRequest = req.url.includes('/api/auth/login');
        if (err.status === 401 && !isLoginRequest && token) {
          authService.logout();
          toastService.error('Your session has expired. Please sign in again.');
          router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
        } else if (err.status === 429) {
          toastService.error('Too many requests. Please wait a moment and try again.');
        }
      }
      return throwError(() => err);
    })
  );
};
