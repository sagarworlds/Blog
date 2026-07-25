import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { 
  PagedResult, PostList, PostDetail, CreatePostRequest, 
  UpdatePostRequest, Tag, CreateCommentRequest, Comment 
} from '../models/blog.models';

@Injectable({
  providedIn: 'root'
})
export class PostService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:5234/api/posts';

  getPosts(
    page: number = 1, 
    pageSize: number = 9, 
    category?: string, 
    tag?: string, 
    search?: string
  ): Observable<PagedResult<PostList>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());

    if (category) params = params.set('category', category);
    if (tag) params = params.set('tag', tag);
    if (search) params = params.set('search', search);

    return this.http.get<PagedResult<PostList>>(this.apiUrl, { params });
  }

  getFeaturedPosts(count: number = 5): Observable<PostList[]> {
    return this.http.get<PostList[]>(`${this.apiUrl}/featured?count=${count}`);
  }

  getPostBySlug(slug: string): Observable<PostDetail> {
    return this.http.get<PostDetail>(`${this.apiUrl}/${slug}`);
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

  deletePost(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  addComment(id: number, comment: CreateCommentRequest): Observable<Comment> {
    return this.http.post<Comment>(`${this.apiUrl}/${id}/comments`, comment);
  }
}
