import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeedItem } from '@shared/models';
import { SocialService } from '@shared/services/social.service';
import { AuthService } from '@shared/services/auth.service';

@Component({
  selector: 'app-share-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (visible && post) {
      <!-- Backdrop at z-index 1055, above comments modal (1045) -->
      <div class="share-backdrop" (click)="close()"></div>
      <!-- Content at z-index 1060 -->
      <div class="share-modal-overlay" (click)="close()">
         
        <div class="share-modal-content" (click)="$event.stopPropagation()">
          <p class="text-success small text-center mt-2 mb-0">
              <i class="bi bi-check-circle"></i> If the app doesn't load the link automatically, click the 'Copy Link' and  just paste it into the app to share! You can add more details in the app.
            </p>
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h5 class="mb-0">Share to</h5>
            <button type="button" class="btn-close" (click)="close()"></button>
          </div>

          <div class="share-grid">
            <button class="share-btn" (click)="shareVia('whatsapp')">
              <i class="bi bi-whatsapp" style="color:#25d366;"></i>
              <span>WhatsApp</span>
            </button>
            <button class="share-btn" (click)="shareVia('facebook')">
              <i class="bi bi-facebook" style="color:#1877f2;"></i>
              <span>Facebook</span>
            </button>
          <!--  <button class="share-btn" (click)="shareVia('twitter')">
              <i class="bi bi-twitter-x" style="color:#000;"></i>
              <span>X</span>
            </button> -->
            <button class="share-btn" (click)="shareVia('telegram')">
              <i class="bi bi-telegram" style="color:#0088cc;"></i>
              <span>Telegram</span>
            </button>
             <button class="share-btn" (click)="shareVia('linkedin')">
              <i class="bi bi-linkedin" style="color:#0a66c2;"></i>
              <span>LinkedIn</span>
            </button>
          <!-- #region   <button class="share-btn" (click)="shareVia('tiktok')">
              <svg class="tiktok-icon" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1 0-5.78 2.92 2.92 0 0 1 .88.13v-3.5a6.37 6.37 0 0 0-.88-.07 6.34 6.34 0 0 0 0 12.68 6.34 6.34 0 0 0 6.34-6.34V9.06a8.16 8.16 0 0 0 3.76.92V6.69z"/>
              </svg>
              <span>TikTok</span>
            </button> -->
            <button class="share-btn" (click)="shareVia('email')">
              <i class="bi bi-envelope" style="color:#ea4335;"></i>
              <span>Email</span>
            </button>
            <button class="share-btn" (click)="copyLink()">
              <i class="bi bi-link-45deg" style="color:#555;"></i>
              <span>{{ copied ? 'Copied!' : 'Copy Link' }}</span>
            </button>
          </div>

          @if (shareRecorded) {
            <p class="text-success small text-center mt-2 mb-0">
              <i class="bi bi-check-circle"></i> Share recorded!
            </p>
          }
          @if (tiktokMsg) {
            <p class="text-info small text-center mt-2 mb-0">
              <i class="bi bi-info-circle"></i> {{ tiktokMsg }}
            </p>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    .share-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.3);
      z-index: 1055;
    }
    .share-modal-overlay {
      position: fixed;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1060;
    }
    .share-modal-content {
      background: white;
      border-radius: 12px;
      padding: 20px;
      width: 90%;
      max-width: 400px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.3);
    }
  `]
})
export class ShareModalComponent implements OnChanges {
  @Input() visible = false;
  @Input() post: FeedItem | null = null;
  @Output() closed = new EventEmitter<void>();
  @Output() shared = new EventEmitter<{ postId: number; postType: string; count: number }>();
 
  copied = false;
  shareRecorded = false;
  tiktokMsg = '';
 
  constructor(
    private socialService: SocialService,
    private authService: AuthService
  ) {}
 
  /** Reset state when modal opens */
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['visible'] && this.visible) {
      this.shareRecorded = false;
      this.copied = false;
      this.tiktokMsg = '';
    }
  }
 
  get shareUrl(): string {
    if (!this.post) return '';
    const base = window.location.origin;
    if (this.post.postType === 'video') {
      return `${base}/videos/${this.post.id}`;
    }
    return `${base}/${this.post.postType === 'general' ? 'posts' : 'devotionals'}/${this.post.id}`;
  }
 
  get shareTitle(): string {
    return this.post ? `${this.post.topic} by ${this.post.authorName}` : '';
  }
 
  shareVia(platform: string): void {
    const url = encodeURIComponent(this.shareUrl);
    const title = encodeURIComponent(this.shareTitle);
    const rawUrl = this.shareUrl;
    const rawTitle = this.shareTitle;
    let shareLink = '';
 
    // On mobile, prefer the Web Share API for platforms that support deep linking
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
 
    switch (platform) {
      case 'whatsapp':
        shareLink = `https://api.whatsapp.com/send?text=${title}%20${url}`;
        break;
 
      case 'facebook':
        shareLink = `https://www.facebook.com/sharer/sharer.php?u=${url}&quote=${title}`;
        break;
 
      /*case 'twitter':
        // X mobile app registers the twitter:// scheme but also intercepts
        // x.com intent links. Using intent/post (not intent/tweet) is the
        // current supported endpoint. On mobile this opens the X app directly.
        if (isMobile) {
          this.openWithAppFallback(
            `twitter://post?message=${title}%20${url}`,
            `https://x.com/intent/post?text=${title}&url=${url}`
          );
        } else {
          shareLink = `https://x.com/intent/post?text=${title}&url=${url}`;
        }
        break; */
 
      case 'telegram':
        shareLink = `https://t.me/share/url?url=${url}&text=${title}`;
        break;
 
      case 'linkedin':
        if (isMobile) {
          this.openWithAppFallback(
            `linkedin://sharing/share-offsite/?url=${url}`,
            `https://www.linkedin.com/sharing/share-offsite/?url=${url}`
          );
        } else {
          shareLink = `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;
        }
        break;
 
      /*case 'tiktok':
        // TikTok has no web share URL API — copy the link and notify the user
        this.copyLinkWithToast(
          'TikTok doesn\u2019t support direct link sharing. Link copied \u2014 paste it into your TikTok post!'
        );
        this.recordShare();
        break;*/
 
      case 'email':
        shareLink = `mailto:?subject=${title}&body=${title}%20${url}`;
        break;
    }
 
    if (shareLink) {
      window.open(shareLink, '_blank', 'noopener,width=600,height=500');
    }
 
    this.recordShare();
  }
 
  copyLink(): void {
    this.copyLinkWithToast();
    this.recordShare();
  }
 
  /** Copy link to clipboard and optionally show a custom message (used by TikTok fallback) */
  private copyLinkWithToast(message?: string): void {
    navigator.clipboard.writeText(this.shareUrl).then(() => {
      this.copied = true;
      if (message) {
        this.tiktokMsg = message;
        setTimeout(() => this.tiktokMsg = '', 4000);
      }
      setTimeout(() => this.copied = false, 2000);
    });
  }
 
  /**
   * Try to open a native app via deep link scheme (e.g. twitter://, linkedin://).
   * If the app isn't installed the scheme silently fails — after 1.5s we fall back
   * to the regular browser URL.
   */
  private openWithAppFallback(appUrl: string, webUrl: string): void {
    const start = Date.now();
    const timeout = setTimeout(() => {
      // Still on page after 1.5s → app didn't open, fall back to browser
      if (Date.now() - start < 2000) {
        window.open(webUrl, '_blank', 'noopener,width=600,height=500');
      }
    }, 1500);
 
    // If the browser loses focus the app opened — cancel the fallback
    window.addEventListener('blur', () => clearTimeout(timeout), { once: true });
 
    window.location.href = appUrl;
  }
 
  private recordShare(): void {
    if (!this.post || this.shareRecorded) return;
 
    this.socialService.recordShare(this.post.id, this.post.postType).subscribe({
      next: (res) => {
        if (res.ok) {
          this.shareRecorded = true;
          if (this.post) {
            this.post.stats.shares = res.count;
          }
          this.shared.emit({
            postId: this.post!.id,
            postType: this.post!.postType,
            count: res.count
          });
        }
      }
    });
  }
 
  close(): void {
    this.shareRecorded = false;
    this.copied = false;
    this.tiktokMsg = '';
    this.closed.emit();
  }
}
 