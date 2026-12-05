import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { ApiResponse, FeedItem, Page } from '@shared/models';

@Injectable({ providedIn: 'root' })
export class FeedService {
  private readonly API = environment.apiUrl;

  constructor(private http: HttpClient) {}

  /**
   * Get unified feed - mirrors PHP view_updates.php?leo=5&chosen=X
   * chosen: 'all' | 'devotionals' | 'videos' ¦ 'general' ¦ 'devotionals-igbo'
   */
  getFeed(chosen: string = 'devotionals', page: number = 0, size: number = 20): Observable<ApiResponse<Page<FeedItem>>> {
    const params = new HttpParams()
      .set('chosen', chosen)
      .set('page', page.toString())
      .set('size', size.toString());

    return this.http.get<ApiResponse<Page<FeedItem>>>(`${this.API}/feed`, { params });
  }
   getPostByTypeAndId(postType: string, id: number): Observable<ApiResponse<FeedItem>> {
    return this.http.get<ApiResponse<FeedItem>>(`${this.API}/feed/${postType}/${id}`);
  }
  getDevotionalById(id: number): Observable<ApiResponse<FeedItem>> {
    return this.http.get<ApiResponse<FeedItem>>(`${this.API}/devotionals/${id}`);
  }

  getVideoById(id: number): Observable<ApiResponse<FeedItem>> {
    return this.http.get<ApiResponse<FeedItem>>(`${this.API}/videos/${id}`);
  }
}
