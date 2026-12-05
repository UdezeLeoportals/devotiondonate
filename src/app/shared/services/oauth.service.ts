import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, throwError, from, switchMap } from 'rxjs';
import { environment } from '@env/environment';
import { ApiResponse, AuthResponse } from '@shared/models';

declare const google: any;
declare const FB: any;

/**
 * OAuthService — handles Google and Facebook login via their JS SDKs.
 *
 * Flow:
 *   1. Load provider SDK (Google GIS / Facebook SDK)
 *   2. Trigger provider login popup → get provider token
 *   3. Send token to our backend → get our JWT
 *
 * The Google and Facebook client IDs come from environment config.
 */
@Injectable({ providedIn: 'root' })
export class OAuthService {
  private readonly API = environment.apiUrl + '/auth/oauth';
  private googleInitialized = false;
  private facebookInitialized = false;

  constructor(private http: HttpClient) {}

  // ================================================================
  // GOOGLE
  // ================================================================

  /**
   * Initialize Google Identity Services (GIS) and trigger login.
   * Returns an Observable that emits the AuthResponse from our backend.
   */
  loginWithGoogle(): Observable<ApiResponse<AuthResponse>> {
    return from(this.getGoogleToken()).pipe(
      switchMap(idToken =>
        this.http.post<ApiResponse<AuthResponse>>(`${this.API}/google`, { token: idToken })
      ),
      catchError(err => throwError(() => err))
    );
  }
/*
  private getGoogleToken(): Promise<string> {
    return new Promise((resolve, reject) => {
      this.loadGoogleScript().then(() => {
        try {
          google.accounts.id.initialize({
            client_id: environment.googleClientId,
            callback: (response: any) => {
              if (response.credential) {
                resolve(response.credential);
              } else {
                reject(new Error('No credential returned from Google.'));
              }
            },
            auto_select: false,
            cancel_on_tap_outside: true
          });

          // Use One Tap or prompt
          google.accounts.id.prompt((notification: any) => {
            if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
              // Fallback: render a temporary hidden button and click it
              this.googleButtonFallback(resolve, reject);
            }
          });
        } catch (e) {
          reject(e);
        }
      }).catch(reject);
    });
  }
*/

private getGoogleToken(): Promise<string> {
  return new Promise((resolve, reject) => {
    this.loadGoogleScript().then(() => {
      try {
        let resolved = false;

        google.accounts.id.initialize({
          client_id: environment.googleClientId,
          callback: (response: any) => {
            resolved = true;
            const overlay = document.getElementById('g_signin_overlay');
            if (overlay) overlay.remove();

            if (response.credential) {
              resolve(response.credential);
            } else {
              reject(new Error('No credential returned from Google.'));
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true
        });

        // Try One Tap, but fall back after 3 seconds
        google.accounts.id.prompt((notification: any) => {
          if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
            if (!resolved) this.showGoogleButtonOverlay(reject);
          }
        });

        // Safety timeout — if nothing happens in 3 seconds, show button
        setTimeout(() => {
          if (!resolved) {
            google.accounts.id.cancel(); // Cancel the stuck prompt
            this.showGoogleButtonOverlay(reject);
          }
        }, 3000);

      } catch (e) {
        reject(e);
      }
    }).catch(reject);
  });
}
private showGoogleButtonOverlay(reject: (err: any) => void): void {
  // Remove any existing overlay first
  const existing = document.getElementById('g_signin_overlay');
  if (existing) existing.remove();

  // Backdrop
  const backdrop = document.createElement('div');
  backdrop.id = 'g_signin_overlay';
  backdrop.style.cssText = `
    position: fixed; top: 0; left: 0; width: 100%; height: 100%;
    background: rgba(0,0,0,0.4); z-index: 9999;
    display: flex; align-items: center; justify-content: center;
  `;

  // Card
  const card = document.createElement('div');
  card.style.cssText = `
    background: white; padding: 28px 32px; border-radius: 14px;
    box-shadow: 0 8px 30px rgba(0,0,0,0.25); text-align: center;
    min-width: 300px; max-width: 360px;
  `;

  // Title
  const title = document.createElement('p');
  title.textContent = 'Sign in with your Google account';
  title.style.cssText = 'margin: 0 0 18px; font-size: 15px; color: #333; font-weight: 500;';
  card.appendChild(title);

  // Button container
  const btnContainer = document.createElement('div');
  card.appendChild(btnContainer);

  // Render the Google button — uses the callback from initialize() above
  google.accounts.id.renderButton(btnContainer, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
    text: 'signin_with',
    width: 280,
    logo_alignment: 'left'
  });

  // Cancel button
  const closeBtn = document.createElement('button');
  closeBtn.textContent = 'Cancel';
  closeBtn.style.cssText = `
    display: block; margin: 16px auto 0; background: none;
    border: 1px solid #dadce0; padding: 8px 24px; border-radius: 8px;
    cursor: pointer; font-size: 13px; color: #5f6368;
  `;
  closeBtn.onclick = () => {
    backdrop.remove();
    reject(new Error('Google login cancelled.'));
  };
  card.appendChild(closeBtn);

  // Click backdrop to close
  backdrop.onclick = (e) => {
    if (e.target === backdrop) {
      backdrop.remove();
      reject(new Error('Google login cancelled.'));
    }
  };

  backdrop.appendChild(card);
  document.body.appendChild(backdrop);

  // Auto-cleanup after 2 minutes
  setTimeout(() => {
    const el = document.getElementById('g_signin_overlay');
    if (el) el.remove();
  }, 120000);
}
  private googleButtonFallback(resolve: (token: string) => void, reject: (err: any) => void): void {
    // Create a temporary container for the Google Sign-In button
    const container = document.createElement('div');
    container.id = 'g_signin_tmp';
    container.style.position = 'fixed';
    container.style.top = '50%';
    container.style.left = '50%';
    container.style.transform = 'translate(-50%, -50%)';
    container.style.zIndex = '10000';
    container.style.background = 'white';
    container.style.padding = '30px';
    container.style.borderRadius = '12px';
    container.style.boxShadow = '0 8px 30px rgba(0,0,0,0.3)';
    document.body.appendChild(container);

    google.accounts.id.renderButton(container, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'signin_with',
      width: 280
    });

    // Add close button
    const closeBtn = document.createElement('button');
    closeBtn.textContent = '✕ Close';
    closeBtn.style.cssText = 'display:block;margin:10px auto 0;background:none;border:1px solid #ccc;padding:6px 16px;border-radius:6px;cursor:pointer;font-size:13px;';
    closeBtn.onclick = () => {
      container.remove();
      reject(new Error('Google login cancelled.'));
    };
    container.appendChild(closeBtn);

    // Override the callback to capture the token and clean up
    google.accounts.id.initialize({
      client_id: environment.googleClientId,
      callback: (response: any) => {
        container.remove();
        if (response.credential) {
          resolve(response.credential);
        } else {
          reject(new Error('No credential returned from Google.'));
        }
      }
    });

    // Re-render after re-init
    const btnDiv = container.querySelector('[id^="g_"]');
    if (!btnDiv) {
      google.accounts.id.renderButton(container.insertBefore(document.createElement('div'), closeBtn), {
        type: 'standard', theme: 'outline', size: 'large', text: 'signin_with', width: 280
      });
    }
  }

  private loadGoogleScript(): Promise<void> {
    if (this.googleInitialized && typeof google !== 'undefined') {
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      if (document.getElementById('google-gis-script')) {
        this.googleInitialized = true;
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.id = 'google-gis-script';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => { this.googleInitialized = true; resolve(); };
      script.onerror = () => reject(new Error('Failed to load Google Sign-In SDK.'));
      document.head.appendChild(script);
    });
  }

  // ================================================================
  // FACEBOOK
  // ================================================================

  /**
   * Initialize Facebook SDK and trigger login.
   * Returns an Observable that emits the AuthResponse from our backend.
   */
  loginWithFacebook(): Observable<ApiResponse<AuthResponse>> {
    return from(this.getFacebookToken()).pipe(
      switchMap(accessToken =>
        this.http.post<ApiResponse<AuthResponse>>(`${this.API}/facebook`, { token: accessToken })
      ),
      catchError(err => throwError(() => err))
    );
  }

  private getFacebookToken(): Promise<string> {
    return new Promise((resolve, reject) => {
      this.loadFacebookScript().then(() => {
        FB.login((response: any) => {
          if (response.authResponse && response.authResponse.accessToken) {
            resolve(response.authResponse.accessToken);
          } else {
            reject(new Error('Facebook login was cancelled or failed.'));
          }
        }, { scope: 'email,public_profile' });
      }).catch(reject);
    });
  }

  private loadFacebookScript(): Promise<void> {
    if (this.facebookInitialized && typeof FB !== 'undefined') {
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      // Set up the global callback
      (window as any).fbAsyncInit = () => {
        FB.init({
          appId: environment.facebookAppId,
          cookie: true,
          xfbml: false,
          version: 'v19.0'
        });
        this.facebookInitialized = true;
        resolve();
      };

      if (document.getElementById('facebook-jssdk')) {
        if (typeof FB !== 'undefined') {
          this.facebookInitialized = true;
          resolve();
        }
        return;
      }

      const script = document.createElement('script');
      script.id = 'facebook-jssdk';
      script.src = 'https://connect.facebook.net/en_US/sdk.js';
      script.async = true;
      script.defer = true;
      script.onerror = () => reject(new Error('Failed to load Facebook SDK.'));
      document.head.appendChild(script);
    });
  }
}
