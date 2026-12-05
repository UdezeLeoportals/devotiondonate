import { Injectable } from '@angular/core';
import { HttpClient, HttpEventType, HttpRequest } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { environment } from '@env/environment';
import { ApiResponse } from '@shared/models';

@Injectable({ providedIn: 'root' })
export class PostService {
  private readonly API = environment.apiUrl;

  constructor(private http: HttpClient) {}

  // ==================== Devotional ====================

  createDevotional(data: any, image?: File): Observable<ApiResponse<any>> {
    const formData = new FormData();
    formData.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }));
    if (image) {
      formData.append('image', image);
    }
    return this.http.post<ApiResponse<any>>(`${this.API}/devotionals`, formData)
      .pipe(catchError(err => throwError(() => err)));
  }
getMyDevotionImages(): Observable<any> {
  return this.http.get<any>(`${this.API}/devotionals/my-images`);
}
//set verse of the day
setVerseOfTheDay(data: any): Observable<ApiResponse<any>> {
  return this.http.post<ApiResponse<any>>(`${this.API}/devotionals/verse-of-the-day`, data)
    .pipe(catchError(err => throwError(() => err)));
} 
getVerseOfTheDay(): Observable<ApiResponse<any>> {
  return this.http.get<ApiResponse<any>>(`${this.API}/devotionals/get-verse-of-the-day`);
}
  /** Load all church devotionals for the dropdown */
  getChurchDevotionals(): Observable<ApiResponse<any[]>> {
    return this.http.get<ApiResponse<any[]>>(`${this.API}/devotionals/church-list`);
  }

  /** Load a devotion author by ID (returns authorFullname, authorImage, devotionName) */
  getDevotionAuthor(authorId: number): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.API}/devotionals/author/${authorId}`);
  }

  // ==================== Video ====================

  createVideo(data: any, videoFile: File, onProgress?: (pct: number) => void): Observable<ApiResponse<any>> {
    const formData = new FormData();
    formData.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }));
    formData.append('video', videoFile);

    const req = new HttpRequest('POST', `${this.API}/videos`, formData, {
      reportProgress: true
    });

    return new Observable(observer => {
      this.http.request(req).subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress) {
            if (event.total && onProgress) {
              const pct = Math.round((event.loaded / event.total) * 100);
              onProgress(pct);
            }
          } else if (event.type === HttpEventType.Response) {
            const body = event.body as ApiResponse<any>;
            observer.next(body);
            observer.complete();
          }
        },
        error: (err) => {
          observer.error(err);
        }
      });
    });
  }

  uploadThumbnail(videoId: number, thumbnail: Blob): Observable<ApiResponse<any>> {
    const formData = new FormData();
    formData.append('thumbnail', thumbnail, `thumb_${videoId}.jpg`);
    return this.http.post<ApiResponse<any>>(`${this.API}/videos/${videoId}/thumbnail`, formData)
      .pipe(catchError(err => throwError(() => err)));
  }

  // ==================== General Post ====================

  createGeneralPost(data: any, images?: File[]): Observable<ApiResponse<any>> {
    const formData = new FormData();
    formData.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }));
    if (images) {
      images.forEach(img => formData.append('images', img));
    }
    return this.http.post<ApiResponse<any>>(`${this.API}/posts`, formData)
      .pipe(catchError(err => throwError(() => err)));
  }

  // ==================== Scripture Lookups ====================

  getBooks(testamentId: number): Observable<ApiResponse<any[]>> {
    return this.http.get<ApiResponse<any[]>>(`${this.API}/scripture/books?testamentId=${testamentId}`);
  }

  getChapters(bookId: number): Observable<ApiResponse<number[]>> {
    return this.http.get<ApiResponse<number[]>>(`${this.API}/scripture/chapters?bookId=${bookId}`);
  }

  getVerses(bookId: number, chapter: number): Observable<ApiResponse<any[]>> {
    return this.http.get<ApiResponse<any[]>>(
      `${this.API}/scripture/verses?bookId=${bookId}&chapter=${chapter}`);
  }
}
