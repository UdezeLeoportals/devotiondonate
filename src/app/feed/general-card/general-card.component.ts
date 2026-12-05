import { Component, Input, Output, EventEmitter, ElementRef, ViewChild, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeedItem } from '@shared/models';
import { SocialService } from '@shared/services/social.service';
import { AuthService } from '@shared/services/auth.service';
import { TimeAgoPipe } from '@shared/pipes/time-ago.pipe';
import { SafeHtmlPipe } from "../../pipes/safe-html-pipe";

const FALLBACK_IMG = 'data:image/svg+xml;base64,' + btoa(
  '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="#ddd"/><text x="50" y="55" text-anchor="middle" fill="#999" font-size="14">No Image</text></svg>'
);

@Component({
  selector: 'app-general-card',
  standalone: true,
  imports: [CommonModule, TimeAgoPipe, SafeHtmlPipe],
  template: `
    <div class="card shadow-sm general-card mb-3" #cardEl
         [attr.data-id]="post.id" data-type="general">
      <div class="card-body">

        <span class="badge bg-secondary mb-2"><i class="bi bi-pencil-square"></i> Post</span>

        <!-- Author meta -->
        <div class="poster-row d-flex align-items-center gap-2 mb-2">
          <img [src]="authorAvatarUrl" alt="" class="rounded-circle"
               style="width:40px;height:40px;object-fit:cover;"
               (error)="onImgError($event)">
          <div style="display:flex;flex-direction:column;">
            <span class="fw-semibold fs-6" style="color:#000;">{{ post.authorName }}</span>
            <small class="text-muted">{{ post.datetime | timeAgo:'Posted ':' ago' }}</small>
          </div>
        </div>

        <!-- Title -->
        @if (post.topic) {
          <h5 class="text-center mb-2"><b>{{ post.topic }}</b></h5>
        }

        <!-- Content with read more / show less -->
        @if (post.details) {
          <div class="devot-text fs-6 mb-2">
            <span [innerHTML]="(showFull ? post.details : preview) | safeHtml"></span>
            @if (hasMore) {
              <span [hidden]="showFull">… </span>
              <button type="button" class="btn btn-link p-0 read-toggle"
                      (click)="toggleReadMore()">
                {{ showFull ? 'Show less' : 'Read more' }}
              </button>
            }
          </div>
        }

        <!-- Images: single image OR slideshow -->
        @if (imageUrls.length === 1) {
          <img [src]="imageUrls[0]" alt="Post image"
               class="img-fluid rounded mt-2 mb-2 post-image" loading="lazy"
               (error)="onPostImgError($event)">
        }

       @if (imageUrls.length > 1) {
          <div class="text-muted small mb-1"><i class="bi bi-images"></i> {{ imageUrls.length }} photos</div>
          <div class="slideshow mt-2 mb-2">
            <div class="slide-container" (touchstart)="onTouchStart($event)" (touchend)="onTouchEnd($event)">
            <div class="slide-counter">{{ currentSlide + 1 }} / {{ imageUrls.length }}</div>
             <img [src]="imageUrls[currentSlide]" alt="Image {{ currentSlide + 1 }}"
                   class="slide-img" loading="lazy"
                   (error)="onPostImgError($event)">
              <button class="slide-btn slide-prev" (click)="prevSlide()"
                      [style.display]="currentSlide === 0 ? 'none' : 'flex'">
                <i class="bi bi-chevron-left"></i>
              </button>
              <button class="slide-btn slide-next" (click)="nextSlide()"
                      [style.display]="currentSlide === imageUrls.length - 1 ? 'none' : 'flex'">
                <i class="bi bi-chevron-right"></i>
              </button>
            </div>
            <div class="slide-dots">
              @for (url of imageUrls; track $index) {
                <span class="dot" [class.active]="$index === currentSlide"
                      (click)="goToSlide($index)"></span>
              }
            </div>
          </div>
        }

        <!-- Stats row -->
        <div class="stats-row d-flex flex-wrap gap-3 text-muted small mb-1">
          <span><i class="bi bi-hand-thumbs-up"></i> {{ post.stats.likes }} {{ post.stats.likes < 2 ? 'Like' : 'Likes' }} </span>
          <a href="javascript:void(0)" class="text-muted text-decoration-none"
             (click)="onCommentsClick()">
            <i class="bi bi-chat"></i> {{ post.stats.comments }} {{ post.stats.comments < 2 ? 'Comment' : 'Comments' }}
          </a>
          <span><i class="bi bi-share"></i> {{ post.stats.shares }} {{ post.stats.shares < 2 ? 'Share' : 'Shares'}}</span>
          <span><i class="bi bi-eye"></i> {{ post.stats.views }} {{ post.stats.views < 2 ? 'View' : 'Views' }} </span>
        </div>

        <!-- Action buttons -->
        <div class="d-flex gap-2 mt-2">
          <button class="btn btn-sm devotion-action-btn"
                  [class.btn-primary]="post.likedByCurrentUser"
                  [class.btn-outline-primary]="!post.likedByCurrentUser"
                  (click)="onLike()">
            <i class="bi" [class.bi-hand-thumbs-up-fill]="post.likedByCurrentUser"
               [class.bi-hand-thumbs-up]="!post.likedByCurrentUser"></i>
            {{ post.likedByCurrentUser ? 'Liked' : 'Like' }}
          </button>
          <button class="btn btn-sm btn-outline-secondary devotion-action-btn"
                  (click)="onCommentsClick()">
            <i class="bi bi-chat"></i> Comment
          </button>
          <button class="btn btn-sm btn-outline-success devotion-action-btn"
                  (click)="openShare.emit(post)">
            <i class="bi bi-share"></i> Share
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .general-card { border-left: 3px solid #6c757d; }

    .post-image {
      display: block; max-height: 500px; width: 100%; object-fit: cover; border-radius: 8px;
    }

    /* Slideshow */
    .slideshow { position: relative; }
    .slide-container { position: relative; overflow: hidden; border-radius: 8px; background: #f0f0f0; }
    .slide-img {
      display: block; width: 100%; max-height: 500px; object-fit: contain; background: #f0f0f0;
      transition: opacity 0.3s ease;
    }
    .slide-btn {
      position: absolute; top: 50%; transform: translateY(-50%);
      width: 36px; height: 36px; border-radius: 50%;
      background: rgba(0,0,0,0.5); color: #fff; border: none;
      display: flex; align-items: center; justify-content: center;
      cursor: pointer; font-size: 1.1rem; transition: background 0.2s;
      z-index: 2;
    }
    .slide-btn:hover { background: rgba(0,0,0,0.75); }
    .slide-prev { left: 8px; }
    .slide-next { right: 8px; }
    .slide-dots {
      display: flex; justify-content: center; gap: 6px; margin-top: 8px;
    }
    .dot {
      width: 8px; height: 8px; border-radius: 50%; background: #ccc; cursor: pointer;
      transition: background 0.2s;
    }
    .dot.active { background: #1B3A5C; }

    .read-toggle { font-size: 0.85rem; vertical-align: baseline; }
    .devotion-action-btn { font-size: 0.82rem; }
  `]
})
export class GeneralCardComponent implements OnInit, OnDestroy {
  @Input({ required: true }) post!: FeedItem;
  @Output() openComments = new EventEmitter<FeedItem>();
  @Output() openShare = new EventEmitter<FeedItem>();
  @ViewChild('cardEl', { static: true }) cardElRef!: ElementRef<HTMLElement>;

  showFull = false;
  currentSlide = 0;
  private viewTracked = false;
  private focusTimer: any = null;
  private focusStartTime = 0;
  private accumulatedFocusMs = 0;
  private observer?: IntersectionObserver;
  private readonly PREVIEW_LIMIT = 400;
  private readonly VIEW_THRESHOLD_MS = 10000; // 10 seconds
  private touchStartX = 0;
  private touchStartY = 0;

  constructor(
    private socialService: SocialService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    // Set up IntersectionObserver for view tracking (10 sec in viewport)
    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            this.startFocusTimer();
          } else {
            this.pauseFocusTimer();
          }
        });
      },
      { threshold: 0.5 }
    );
    this.observer.observe(this.cardElRef.nativeElement);
  }

  ngOnDestroy(): void {
    this.pauseFocusTimer();
    this.observer?.disconnect();
  }

  // ==================== View Tracking ====================

  private startFocusTimer(): void {
    if (this.viewTracked) return;
    this.focusStartTime = Date.now();
    this.focusTimer = setInterval(() => {
      const elapsed = this.accumulatedFocusMs + (Date.now() - this.focusStartTime);
      if (elapsed >= this.VIEW_THRESHOLD_MS) {
        this.recordView();
      }
    }, 1000);
  }

onTouchStart(event: TouchEvent): void {
  this.touchStartX = event.changedTouches[0].screenX;
  this.touchStartY = event.changedTouches[0].screenY;
}

onTouchEnd(event: TouchEvent): void {
  const deltaX = event.changedTouches[0].screenX - this.touchStartX;
  const deltaY = event.changedTouches[0].screenY - this.touchStartY;
  // Only swipe if horizontal movement is greater than vertical (not scrolling)
  if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 50) {
    if (deltaX < 0) {
      this.nextSlide();  // swipe left → next
    } else {
      this.prevSlide();  // swipe right → previous
    }
  }
}
  
  private pauseFocusTimer(): void {
    if (this.focusTimer) {
      clearInterval(this.focusTimer);
      this.focusTimer = null;
      if (this.focusStartTime > 0) {
        this.accumulatedFocusMs += Date.now() - this.focusStartTime;
        this.focusStartTime = 0;
      }
    }
  }

  private recordView(): void {
    if (this.viewTracked) return;
    this.viewTracked = true;
    this.pauseFocusTimer();
    this.socialService.recordView(this.post.id, 'general').subscribe({
      next: (res) => {
        if (res.ok) this.post.stats.views = res.count;
      }
    });
  }

  /** Interactions that also count as a view */
  private triggerViewOnInteraction(): void {
    if (!this.viewTracked) this.recordView();
  }

  // ==================== Content ====================

  get preview(): string {
    if (!this.post.details) return '';
    return this.post.details.length > this.PREVIEW_LIMIT
      ? this.post.details.substring(0, this.PREVIEW_LIMIT) : this.post.details;
  }

  get hasMore(): boolean {
    return (this.post.details?.length || 0) > this.PREVIEW_LIMIT;
  }

  get authorAvatarUrl(): string {
    const avatar = this.post.authorAvatar;
   /* if(this.post.oauthImage != null && this.post.oauthImage !== undefined && this.post.oauthImage !== '') {
      return this.post.oauthImage;
    }*/
   // FALLBACK_IMG is a simple gray box with "No Image" text, used when avatar is missing or invalid
    if (!avatar || avatar === 'dummy.jpg' || avatar === 'null') return `/api/uploads/profiles/dummy.jpg`;
    if (avatar.startsWith('/') || avatar.startsWith('http') || avatar.startsWith('data:')) return avatar;
    return `/api/uploads/profiles/${avatar}`;
  }

  /** Parse imageUrls from the post — stored in mediaUrl as JSON array or comma-separated */
  get imageUrls(): string[] {
    if (!this.post.mediaUrl) return [];
    // If it's a JSON array string like ["/api/uploads/images/xxx.jpg",...]
    if (this.post.mediaUrl.startsWith('[')) {
      try { return JSON.parse(this.post.mediaUrl); } catch { return []; }
    }
    // Single image URL
    return [this.post.mediaUrl];
  }

  toggleReadMore(): void {
    this.showFull = !this.showFull;
    if (this.showFull) this.triggerViewOnInteraction();
  }

  // ==================== Slideshow ====================

  prevSlide(): void {
    if (this.currentSlide > 0) {
      this.currentSlide--;
      this.triggerViewOnInteraction();
    }
  }

  nextSlide(): void {
    if (this.currentSlide < this.imageUrls.length - 1) {
      this.currentSlide++;
      this.triggerViewOnInteraction();
    }
  }

  goToSlide(index: number): void {
    this.currentSlide = index;
    this.triggerViewOnInteraction();
  }

  // ==================== Social ====================

  onLike(): void {
    if (!this.authService.isLoggedIn()) return;
    const wasLiked = this.post.likedByCurrentUser;
    this.post.likedByCurrentUser = !wasLiked;
    this.post.stats.likes += wasLiked ? -1 : 1;

    this.socialService.toggleLike(this.post.id, 'general').subscribe({
      next: (res) => {
        this.post.stats.likes = res.count;
        this.post.likedByCurrentUser = res.toggled;
      },
      error: () => {
        this.post.likedByCurrentUser = wasLiked;
        this.post.stats.likes += wasLiked ? 1 : -1;
      }
    });
  }

  onCommentsClick(): void {
    this.triggerViewOnInteraction();
    this.openComments.emit(this.post);
  }

  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (!img.src.startsWith('data:')) img.src = FALLBACK_IMG;
  }

  onPostImgError(event: Event): void {
    (event.target as HTMLImageElement).style.display = 'none';
  }
}
