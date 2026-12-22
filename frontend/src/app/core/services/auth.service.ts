import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthResponse,
  ChangePasswordRequest,
  UpdateProfileRequest,
  UserProfile
} from '../models/blog.models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private platformId = inject(PLATFORM_ID);
  private apiUrl = `${environment.apiUrl}/api/auth`;

  readonly currentUser = signal<AuthResponse | null>(null);
  readonly isAuthenticated = signal<boolean>(false);

  constructor() {
    const user = this.getStoredUser();
    if (user) {
      this.currentUser.set(user);
      this.isAuthenticated.set(true);
    }
  }

  login(credentials: { email: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, credentials).pipe(
      tap(res => {
        if (isPlatformBrowser(this.platformId)) {
          localStorage.setItem('auth_token', res.token);
          localStorage.setItem('auth_user', JSON.stringify(res));
        }
        this.currentUser.set(res);
        this.isAuthenticated.set(true);
      })
    );
  }

  getProfile(): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.apiUrl}/me`);
  }

  updateProfile(request: UpdateProfileRequest): Observable<UserProfile> {
    return this.http.put<UserProfile>(`${this.apiUrl}/profile`, request).pipe(
      tap(profile => {
        const current = this.currentUser();
        if (current) {
          const updated: AuthResponse = {
            ...current,
            fullName: profile.fullName,
            bio: profile.bio,
            avatarUrl: profile.avatarUrl
          };
          this.currentUser.set(updated);
          if (isPlatformBrowser(this.platformId)) {
            localStorage.setItem('auth_user', JSON.stringify(updated));
          }
        }
      })
    );
  }

  changePassword(request: ChangePasswordRequest): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(`${this.apiUrl}/change-password`, request);
  }

  logout(): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
    }
    this.currentUser.set(null);
    this.isAuthenticated.set(false);
  }

  getToken(): string | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    return localStorage.getItem('auth_token');
  }

  isAdmin(): boolean {
    return this.currentUser()?.role === 'Admin';
  }

  private getStoredUser(): AuthResponse | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    const stored = localStorage.getItem('auth_user');
    if (!stored) return null;
    try {
      const parsed: AuthResponse = JSON.parse(stored);
      if (new Date(parsed.expiresAt) > new Date()) {
        return parsed;
      }
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      return null;
    } catch {
      return null;
    }
  }
}
