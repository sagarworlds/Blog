import { HttpInterceptorFn, HttpErrorResponse, HttpRequest, HttpHandlerFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, catchError, filter, switchMap, take, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

let isRefreshing = false;
const refreshedToken$ = new BehaviorSubject<string | null>(null);

function withToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}

export const authInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const toastService = inject(ToastService);
  const token = authService.getToken();

  const isAuthEndpoint =
    req.url.includes('/api/auth/login') ||
    req.url.includes('/api/auth/refresh') ||
    req.url.includes('/api/auth/logout') ||
    req.url.includes('/api/auth/forgot-password') ||
    req.url.includes('/api/auth/reset-password');

  return next(withToken(req, token)).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse) {
        if (err.status === 429) {
          toastService.error('Too many requests. Please wait a moment and try again.');
          return throwError(() => err);
        }

        if (err.status === 401 && !isAuthEndpoint && authService.getRefreshToken()) {
          if (!isRefreshing) {
            isRefreshing = true;
            refreshedToken$.next(null);

            return authService.refreshAccessToken().pipe(
              switchMap(res => {
                isRefreshing = false;
                refreshedToken$.next(res.token);
                return next(withToken(req, res.token));
              }),
              catchError(refreshErr => {
                isRefreshing = false;
                authService.clearSession();
                toastService.error('Your session has expired. Please sign in again.');
                router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
                return throwError(() => refreshErr);
              })
            );
          }

          return refreshedToken$.pipe(
            filter((t): t is string => t !== null),
            take(1),
            switchMap(newToken => next(withToken(req, newToken)))
          );
        }

        if (err.status === 401 && !isAuthEndpoint && token) {
          authService.clearSession();
          toastService.error('Your session has expired. Please sign in again.');
          router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
        }
      }
      return throwError(() => err);
    })
  );
};
