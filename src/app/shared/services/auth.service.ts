import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, throwError } from 'rxjs';
import { environment } from '@env/environment';
import {
  ApiResponse, AuthResponse, LoginRequest,
  SignupRequest, UserProfile
} from '@shared/models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly API = environment.apiUrl + '/auth';
  private readonly TOKEN_KEY = 'ds_access_token';
  private readonly REFRESH_KEY = 'ds_refresh_token';
  private readonly USER_KEY = 'ds_user';
  private refreshTimer: any = null;

  /** Reactive user state using Angular signals */
  private currentUserSignal = signal<UserProfile | null>(this.loadUserFromStorage());

  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly isLoggedIn = computed(() => !!this.currentUserSignal());
  readonly isAdmin = computed(() => this.currentUserSignal()?.userType === 'admin');

  constructor(private http: HttpClient, private router: Router) {
    // On startup, check if token is expired or about to expire and refresh proactively
    this.checkAndRefreshOnInit();
  }

  /**
   * On app init, if we have a stored token, check if it's expired or
   * about to expire within 5 minutes. If so, refresh immediately.
   * Also schedules a timer to auto-refresh before next expiry.
   */
  private checkAndRefreshOnInit(): void {
    const token = this.getAccessToken();
    const refresh = this.getRefreshToken();
    if (!token || !refresh) return;

    const expiry = this.getTokenExpiry(token);
    if (!expiry) return;

    const now = Date.now();
    const msUntilExpiry = expiry - now;

    if (msUntilExpiry <= 0) {
      // Already expired — refresh now
      this.refreshToken().subscribe({
        next: () => console.log('Token refreshed on startup'),
        error: () => {
          // Refresh failed — clear stale session
          this.clearAuth();
        }
      });
    } else if (msUntilExpiry < 5 * 60 * 1000) {
      // Expires within 5 minutes — refresh now
      this.refreshToken().subscribe();
    } else {
      // Schedule refresh 5 minutes before expiry
      this.scheduleRefresh(msUntilExpiry);
    }
  }

  /**
   * Schedule automatic token refresh 5 minutes before expiry.
   */
  private scheduleRefresh(msUntilExpiry: number): void {
    if (this.refreshTimer) clearTimeout(this.refreshTimer);
    const refreshIn = Math.max(msUntilExpiry - 5 * 60 * 1000, 10000); // at least 10s
    this.refreshTimer = setTimeout(() => {
      if (this.getRefreshToken()) {
        this.refreshToken().subscribe({
          error: () => this.clearAuth()
        });
      }
    }, refreshIn);
  }

  /**
   * Decode JWT expiry without a library (base64 decode the payload).
   */
  private getTokenExpiry(token: string): number | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
      return payload.exp ? payload.exp * 1000 : null; // exp is in seconds
    } catch {
      return null;
    }
  }

  login(request: LoginRequest): Observable<ApiResponse<AuthResponse>> {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.API}/login`, request)
      .pipe(
        tap(res => {
          if (res.success && res.data) {
            this.storeAuth(res.data);
          }
        }),
        catchError(err => throwError(() => err))
      );
  }

  /**
   * Signup — NO auto-login.
   * Backend returns ApiResponse<null> with a message string.
   * The Angular component shows the message and directs user to check email.
   */
  signup(request: SignupRequest): Observable<ApiResponse<null>> {
    return this.http.post<ApiResponse<null>>(`${this.API}/signup`, request)
      .pipe(catchError(err => throwError(() => err)));
  }
  /**
 * Verify email using the token from the verification link.
 * The backend validates the token and marks the email as verified.
 */
verifyEmail(token: string): Observable<ApiResponse<null>> {
  return this.http.get<ApiResponse<null>>(`${this.API}/verify-email`, {
    params: { token }
  }).pipe(catchError(err => throwError(() => err)));
}
  /**
   * Resend verification email.
   */
  resendVerification(email: string): Observable<ApiResponse<null>> {
    return this.http.post<ApiResponse<null>>(`${this.API}/resend-verification`, { email })
      .pipe(catchError(err => throwError(() => err)));
  }

  refreshToken(): Observable<ApiResponse<AuthResponse>> {
    const refreshToken = this.getRefreshToken();
    return this.http.post<ApiResponse<AuthResponse>>(`${this.API}/refresh`, { refreshToken })
      .pipe(
        tap(res => {
          if (res.success && res.data) {
            this.storeAuth(res.data);
          }
        })
      );
  }

  logout(): void {
    this.http.post(`${this.API}/logout`, {}).subscribe({ error: () => {} });
    this.clearAuth();
    this.router.navigate(['/login']);
  }

  /**
   * Store auth data from OAuth login response.
   * Called by login component after successful Google/Facebook login.
   */
  storeAuthFromOAuth(auth: AuthResponse): void {
    this.storeAuth(auth);
  }

  getAccessToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(this.REFRESH_KEY);
  }

  private storeAuth(auth: AuthResponse): void {
    localStorage.setItem(this.TOKEN_KEY, auth.accessToken);
    localStorage.setItem(this.REFRESH_KEY, auth.refreshToken);

    const user: UserProfile = {
      id: auth.userId,
      email: auth.email,
      fullName: auth.fullName,
      userType: auth.userType,
      profileImage: auth.profileImage
    };
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    this.currentUserSignal.set(user);

    // Schedule next proactive refresh based on new token's expiry
    const expiry = this.getTokenExpiry(auth.accessToken);
    if (expiry) {
      this.scheduleRefresh(expiry - Date.now());
    }
  }

// ================================================================
// ADD THIS METHOD to your existing auth.service.ts
// ================================================================
//
// This allows the Edit Profile component to update the locally
// stored user info (name, profile image) after a successful edit,
// so the header displays the updated info immediately.
//
// Add this inside your AuthService class:

/**
 * Update the locally stored user data (e.g., after profile edit).
 * This updates both localStorage and the reactive signal/BehaviorSubject.
 */
updateStoredUser(user: any): void {
  localStorage.setItem(this.USER_KEY, JSON.stringify(user));
  // If you use a signal:
    this.currentUserSignal.set(user);
  // If you use a BehaviorSubject:
  //   this.currentUser$.next(user);
  // Adjust based on your actual AuthService implementation.
}

  private clearAuth(): void {
    if (this.refreshTimer) { clearTimeout(this.refreshTimer); this.refreshTimer = null; }
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.currentUserSignal.set(null);
  }

  private loadUserFromStorage(): UserProfile | null {
    const json = localStorage.getItem(this.USER_KEY);
    return json ? JSON.parse(json) : null;
  }
}
