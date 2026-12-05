import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { ApiResponse } from '@shared/models';

@Injectable({ providedIn: 'root' })
export class BibleService {
  private readonly API = environment.apiUrl + '/bible';

  constructor(private http: HttpClient) {}

  getBooks(): Observable<ApiResponse<any[]>> {
    return this.http.get<ApiResponse<any[]>>(`${this.API}/books`);
  }

  getBook(id: number): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.API}/books/${id}`);
  }

  getChapters(bookId: number): Observable<ApiResponse<any[]>> {
    return this.http.get<ApiResponse<any[]>>(`${this.API}/books/${bookId}/chapters`);
  }

  getVerses(bookId: number, chapter: number): Observable<ApiResponse<any[]>> {
    return this.http.get<ApiResponse<any[]>>(`${this.API}/books/${bookId}/chapters/${chapter}/verses`);
  }

  searchBible(query: string, page: number = 0, size: number = 100): Observable<ApiResponse<any>> {
    const params = new HttpParams()
      .set('q', query).set('page', page.toString()).set('size', size.toString());
    return this.http.get<ApiResponse<any>>(`${this.API}/search`, { params });
  }

  getCommentary(chapterId: number, page: number = 0, size: number = 50): Observable<ApiResponse<any>> {
    const params = new HttpParams().set('page', page.toString()).set('size', size.toString());
    return this.http.get<ApiResponse<any>>(`${this.API}/commentary/${chapterId}`, { params });
  }

  addCommentary(chapterId: number, commentary: string): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.API}/commentary`, { chapterId, commentary });
  }

  checkNewCommentaries(chapterId: number, since: string): Observable<ApiResponse<boolean>> {
    const params = new HttpParams().set('since', since);
    return this.http.get<ApiResponse<boolean>>(`${this.API}/commentary/${chapterId}/check-new`, { params });
  }

  getChaptersWithCommentary(): Observable<ApiResponse<any[]>> {
    return this.http.get<ApiResponse<any[]>>(`${this.API}/chapters-with-commentary`);
  }
}
