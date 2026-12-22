import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { NewsletterSubscribeResult, NewsletterSubscriber } from '../models/blog.models';

@Injectable({
  providedIn: 'root'
})
export class NewsletterService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/newsletter`;

  subscribe(email: string): Observable<NewsletterSubscribeResult> {
    return this.http.post<NewsletterSubscribeResult>(`${this.apiUrl}/subscribe`, { email });
  }

  getSubscribers(): Observable<NewsletterSubscriber[]> {
    return this.http.get<NewsletterSubscriber[]>(`${this.apiUrl}/subscribers`);
  }

  deleteSubscriber(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/subscribers/${id}`);
  }
}
