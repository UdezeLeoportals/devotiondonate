import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { SocialActionResponse } from '@shared/models';

/**
 * SocialService - mirrors PHP /api/social2.php
 *
 * All actions go to POST /api/social with { postId, postType, action }.
 * The backend handles auth checking for likes and allows anonymous share/read/view.
 */
@Injectable({ providedIn: 'root' })
export class SocialService {
  private readonly API = `${environment.apiUrl}/social`;

  constructor(private http: HttpClient) {}

  /** Toggle like */
  toggleLike(postId: number, postType: string): Observable<SocialActionResponse> {
    return this.http.post<SocialActionResponse>(this.API, {
      postId, postType, action: 'like'
    });
  }

  /** Record share */
  recordShare(postId: number, postType: string): Observable<SocialActionResponse> {
    return this.http.post<SocialActionResponse>(this.API, {
      postId, postType, action: 'share'
    });
  }

  /** Record read for devotionals */
  recordRead(postId: number, postType: string): Observable<SocialActionResponse> {
    return this.http.post<SocialActionResponse>(this.API, {
      postId, postType, action: 'read'
    });
  }

  /** Record view for videos */
  recordView(postId: number, postType: string ='video'): Observable<SocialActionResponse> {
    return this.http.post<SocialActionResponse>(this.API, {
      postId, postType, action: 'view'
    });
  }
}
