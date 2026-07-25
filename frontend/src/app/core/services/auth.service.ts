import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AuthResponse, ContactForm, ContactMessage } from '../models/blog.models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:5234/api/auth';

  readonly currentUser = signal<AuthResponse | null>(this.getStoredUser());
  readonly isAuthenticated = signal<boolean>(!!this.getStoredUser());

  login(credentials: { email: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, credentials).pipe(
      tap(res => {
        localStorage.setItem('auth_token', res.token);
        localStorage.setItem('auth_user', JSON.stringify(res));
        this.currentUser.set(res);
        this.isAuthenticated.set(true);
      })
    );
  }

  logout(): void {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    this.currentUser.set(null);
    this.isAuthenticated.set(false);
  }

  getToken(): string | null {
    return localStorage.getItem('auth_token');
  }

  isAdmin(): boolean {
    const user = this.currentUser();
    return user?.role === 'Admin';
  }

  private getStoredUser(): AuthResponse | null {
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
