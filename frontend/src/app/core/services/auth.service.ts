import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AdminUser,
  AuthResponse,
  ChangePasswordRequest,
  CreateUserRequest,
  UpdateProfileRequest,
  UpdateUserRequest,
  UserProfile
} from '../models/blog.models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private platformId = inject(PLATFORM_ID);
  private apiUrl = `${environment.apiUrl}/api/auth`;
  private usersUrl = `${environment.apiUrl}/api/users`;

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
      tap(res => this.persistSession(res))
    );
  }

  refreshAccessToken(): Observable<AuthResponse> {
    const refreshToken = this.getRefreshToken() || '';
    return this.http.post<AuthResponse>(`${this.apiUrl}/refresh`, { refreshToken }).pipe(
      tap(res => this.persistSession(res))
    );
  }

  forgotPassword(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/forgot-password`, { email });
  }

  resetPassword(token: string, newPassword: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/reset-password`, { token, newPassword });
  }

  getProfile(): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.apiUrl}/me`);
  }

  updateProfile(request: UpdateProfileRequest): Observable<UserProfile> {
    return this.http.put<UserProfile>(`${this.apiUrl}/profile`, request).pipe(
      tap(profile => {
        const current = this.currentUser();
        if (current) {
          this.persistSession({
            ...current,
            fullName: profile.fullName,
            bio: profile.bio,
            avatarUrl: profile.avatarUrl
          });
        }
      })
    );
  }

  changePassword(request: ChangePasswordRequest): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(`${this.apiUrl}/change-password`, request);
  }

  getUsers(): Observable<AdminUser[]> {
    return this.http.get<AdminUser[]>(this.usersUrl);
  }

  createUser(request: CreateUserRequest): Observable<AdminUser> {
    return this.http.post<AdminUser>(this.usersUrl, request);
  }

  updateUser(id: number, request: UpdateUserRequest): Observable<AdminUser> {
    return this.http.put<AdminUser>(`${this.usersUrl}/${id}`, request);
  }

  logout(callServer = true): void {
    const refreshToken = this.getRefreshToken();
    if (callServer && refreshToken) {
      this.http.post(`${this.apiUrl}/logout`, { refreshToken }).subscribe({
        error: () => {}
      });
    }
    this.clearSession();
  }

  clearSession(): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('auth_user');
    }
    this.currentUser.set(null);
    this.isAuthenticated.set(false);
  }

  getToken(): string | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    return localStorage.getItem('auth_token');
  }

  getRefreshToken(): string | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    return localStorage.getItem('refresh_token');
  }

  isAdmin(): boolean {
    return this.currentUser()?.role === 'Admin';
  }

  isEditorOrAdmin(): boolean {
    const role = this.currentUser()?.role;
    return role === 'Admin' || role === 'Editor';
  }

  isStaff(): boolean {
    const role = this.currentUser()?.role;
    return role === 'Admin' || role === 'Editor' || role === 'Author';
  }

  private persistSession(res: AuthResponse): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('auth_token', res.token);
      if (res.refreshToken) {
        localStorage.setItem('refresh_token', res.refreshToken);
      }
      localStorage.setItem('auth_user', JSON.stringify(res));
    }
    this.currentUser.set(res);
    this.isAuthenticated.set(true);
  }

  private getStoredUser(): AuthResponse | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    const stored = localStorage.getItem('auth_user');
    if (!stored) return null;
    try {
      const parsed: AuthResponse = JSON.parse(stored);
      if (new Date(parsed.expiresAt) > new Date() || localStorage.getItem('refresh_token')) {
        return parsed;
      }
      this.clearSession();
      return null;
    } catch {
      return null;
    }
  }
}
