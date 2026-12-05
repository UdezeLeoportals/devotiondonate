import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { ApiResponse, CommentRequest, CommentResponse, Page } from '@shared/models';

@Injectable({ providedIn: 'root' })
export class CommentService {
  private readonly API = `${environment.apiUrl}/comments`;

  constructor(private http: HttpClient) {}

  getComments(postId: number, postType: string, page = 0, size = 20): Observable<ApiResponse<Page<CommentResponse>>> {
    const params = new HttpParams()
      .set('postId', postId)
      .set('postType', postType)
      .set('page', page)
      .set('size', size);

    return this.http.get<ApiResponse<Page<CommentResponse>>>(this.API, { params });
  }

  addComment(request: CommentRequest): Observable<ApiResponse<CommentResponse>> {
    return this.http.post<ApiResponse<CommentResponse>>(this.API, request);
  }

  deleteComment(commentId: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.API}/${commentId}`);
  }
}
