import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  PagedResult,
  PostList,
  PostDetail,
  PostRevision,
  CreatePostRequest,
  UpdatePostRequest,
  Tag,
  CreateCommentRequest,
  Comment,
  AdminComment,
  DashboardStats
} from '../models/blog.models';

@Injectable({
  providedIn: 'root'
})
export class PostService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/posts`;
  private commentsUrl = `${environment.apiUrl}/api/comments`;
  private dashboardUrl = `${environment.apiUrl}/api/dashboard`;

  getPosts(
    page: number = 1,
    pageSize: number = 9,
    category?: string,
    tag?: string,
    search?: string,
    sort?: string,
    status?: string,
    mine: boolean = false
  ): Observable<PagedResult<PostList>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());

    if (category) params = params.set('category', category);
    if (tag) params = params.set('tag', tag);
    if (search) params = params.set('search', search);
    if (sort) params = params.set('sort', sort);
    if (status) params = params.set('status', status);
    if (mine) params = params.set('mine', 'true');

    return this.http.get<PagedResult<PostList>>(this.apiUrl, { params });
  }

  getFeaturedPosts(count: number = 5): Observable<PostList[]> {
    return this.http.get<PostList[]>(`${this.apiUrl}/featured?count=${count}`);
  }

  getRelatedPosts(slug: string, count: number = 3): Observable<PostList[]> {
    return this.http.get<PostList[]>(`${this.apiUrl}/${encodeURIComponent(slug)}/related?count=${count}`);
  }

  getPostBySlug(slug: string): Observable<PostDetail> {
    return this.http.get<PostDetail>(`${this.apiUrl}/${encodeURIComponent(slug)}`);
  }

  getPostById(id: number): Observable<PostDetail> {
    return this.http.get<PostDetail>(`${this.apiUrl}/id/${id}`);
  }

  getTags(): Observable<Tag[]> {
    return this.http.get<Tag[]>(`${this.apiUrl}/tags`);
  }

  createPost(request: CreatePostRequest): Observable<PostDetail> {
    return this.http.post<PostDetail>(this.apiUrl, request);
  }

  updatePost(id: number, request: UpdatePostRequest): Observable<PostDetail> {
    return this.http.put<PostDetail>(`${this.apiUrl}/${id}`, request);
  }

  setPublishStatus(id: number, isPublished: boolean): Observable<{ id: number; isPublished: boolean }> {
    return this.http.patch<{ id: number; isPublished: boolean }>(`${this.apiUrl}/${id}/publish`, { isPublished });
  }

  deletePost(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  getRevisions(postId: number): Observable<PostRevision[]> {
    return this.http.get<PostRevision[]>(`${this.apiUrl}/${postId}/revisions`);
  }

  restoreRevision(postId: number, revisionId: number): Observable<PostDetail> {
    return this.http.post<PostDetail>(`${this.apiUrl}/${postId}/revisions/${revisionId}/restore`, {});
  }

  addComment(id: number, comment: CreateCommentRequest): Observable<Comment> {
    return this.http.post<Comment>(`${this.apiUrl}/${id}/comments`, comment);
  }

  getComments(status?: string): Observable<AdminComment[]> {
    let params = new HttpParams();
    if (status && status !== 'all') {
      params = params.set('status', status);
    }
    return this.http.get<AdminComment[]>(this.commentsUrl, { params });
  }

  approveComment(id: number): Observable<unknown> {
    return this.http.put(`${this.commentsUrl}/${id}/approve`, {});
  }

  rejectComment(id: number): Observable<unknown> {
    return this.http.put(`${this.commentsUrl}/${id}/reject`, {});
  }

  deleteComment(id: number): Observable<void> {
    return this.http.delete<void>(`${this.commentsUrl}/${id}`);
  }

  getDashboardStats(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(`${this.dashboardUrl}/stats`);
  }
}
