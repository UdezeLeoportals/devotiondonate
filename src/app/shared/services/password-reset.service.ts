import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { environment } from '@env/environment';
import { ApiResponse } from '@shared/models';

@Injectable({ providedIn: 'root' })
export class PasswordResetService {
  private readonly API = environment.apiUrl + '/auth/forgot-password';

  constructor(private http: HttpClient) {}

  /** Step 1: Send PIN to email — mirrors send_pin.php */
  sendPin(email: string): Observable<ApiResponse<null>> {
    return this.http.post<ApiResponse<null>>(`${this.API}/send-pin`, { email })
      .pipe(catchError(err => throwError(() => err)));
  }

  /** Step 2: Verify PIN — mirrors verifypin.php */
  verifyPin(email: string, pin: string): Observable<ApiResponse<null>> {
    return this.http.post<ApiResponse<null>>(`${this.API}/verify-pin`, { email, pin })
      .pipe(catchError(err => throwError(() => err)));
  }

  /** Step 3: Reset password — mirrors resetpassword.php */
  resetPassword(email: string, pin: string, password: string, confirmPassword: string): Observable<ApiResponse<null>> {
    return this.http.post<ApiResponse<null>>(`${this.API}/reset`, {
      email, pin, password, confirmPassword
    }).pipe(catchError(err => throwError(() => err)));
  }
}
