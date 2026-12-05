import { Component, Input, Output, EventEmitter, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeedItem } from '@shared/models';
import { SocialService } from '@shared/services/social.service';
import { AuthService } from '@shared/services/auth.service';
import { TimeAgoPipe } from '@shared/pipes/time-ago.pipe';
import { SafeHtmlPipe } from "../../pipes/safe-html-pipe";

/**
 * VideoCard - mirrors PHP renderVideoCard() from DevotionalControllertmp.php
 * Includes: lazy video loading, play overlay, thumbnail, view tracking (after 5s)
 */
@Component({
  selector: 'app-video-card',
  standalone: true,
  imports: [CommonModule, TimeAgoPipe, SafeHtmlPipe],
  template: `
    <div class="card shadow-sm video-card" [attr.data-id]="post.id" data-type="video">
      <div class="card-body">

        <!-- Video badge -->
        <span class="badge bg-danger mb-2"><i class="bi bi-play-circle"></i> Video</span>

        <!-- Author meta -->
        <div class="poster-row">
          <img [src]="authorAvatarUrl" alt="" class="rounded-circle"
               style="width:40px;height:40px;object-fit:cover;"
               (error)="onImgError($event)">
          <div class="author-info">
            <span class="author-name">{{ post.posterName }}</span>
            <small class="author-date">{{ post.datetime | timeAgo:'Posted ':' ago' }}</small>
          </div>
        </div>

        <!-- Topic -->
        <h5 class="text-center mb-2"><b>{{ post.topic | uppercase }}</b></h5>
          @if (post.authorName) {
          <p class="devotion-date mb-2">Speaker: {{ post.authorName }}</p>
        }
        <!-- Description preview -->
        @if (post.details) {
          <div class="devot-text fs-6 mb-2">
           <span [innerHTML]="(showFull ? post.details : preview) | safeHtml"></span>
            @if (hasMore) {
              <span [hidden]="showFull">… </span>
              <button type="button" class="read-toggle" (click)="showFull = !showFull">
                {{ showFull ? 'Show less' : 'Read more' }}
              </button>
            }
          </div>
        }

        <!-- Video container (mirrors PHP video-container structure) -->
        <div class="video-container mt-2 mb-2">
          <div class="video-inner">

            <!-- Play overlay (shown before video loads) -->
            @if (!videoLoaded) {
              <div class="play-overlay" (click)="loadVideo()">
                @if (post.thumbnailUrl) {
                  <img [src]="post.thumbnailUrl" class="video-thumbnail" style="object-position: top;"  alt="Thumbnail">
                }
                <div class="play-btn"></div>
              </div>
            }

          

            <!-- Actual video player (lazy loaded) -->
            
           <!--   <video #videoPlayer
                     [src]="post.mediaUrl"
                     controls
                     playsinline
                     preload="metadata"
                     style="width:100%;height:100%;object-fit:contain;"
                     (loadeddata)="onVideoLoaded()"
                     (error)="onVideoError()"
                     (play)="onPlay()"
                     (pause)="onPause()"
                     (timeupdate)="onTimeUpdate()">
              </video>-->
              <video #videoPlayer
       controls
       playsinline
       muted
       preload="metadata"
       style="width:100%;height:100%;object-fit:contain;"
       
       (error)="onVideoError()"
       (play)="onPlay()"
       (pause)="onPause()"
       (timeupdate)="onTimeUpdate()">

  <!-- Most universal -->
  <source [src]="post.mediaUrl" type="video/mp4">

  <!-- Chrome / Firefox optimized -->
  <source [src]="post.mediaUrl" type="video/webm">

  <!-- Firefox legacy -->
  <source [src]="post.mediaUrl" type="video/ogg">

  <!-- Safari QuickTime -->
  <source [src]="post.mediaUrl" type="video/quicktime">

  <!-- Older mobile devices -->
  <source [src]="post.mediaUrl" type="video/3gpp">

  Your browser does not support the video tag.
</video>
            

            <!-- Error state -->
            @if (videoError) {
              <div class="error-overlay" style="display:flex;align-items:center;justify-content:center;flex-direction:column;position:absolute;inset:0;background:rgba(0,0,0,0.7);color:white;z-index:5;">
                <div style="font-size:2rem;">⚠️</div>
                <div class="text-center mt-2">Unable to load video.<br>Please check your connection.</div>
                <button class="btn btn-outline-light btn-sm mt-2" (click)="retryVideo()">Try Again</button>
              </div>
            }
          </div>
        </div>

        <!-- Stats row -->
        <div class="stats-row d-flex flex-wrap gap-3 text-muted small mb-1">
          <span><i class="bi bi-hand-thumbs-up"></i> {{ post.stats.likes }} {{ post.stats.likes < 2 ? 'Like' : 'Likes' }} </span>
          <a href="javascript:void(0)" class="text-muted text-decoration-none"
             (click)="openComments.emit(post)">
            <i class="bi bi-chat"></i> {{ post.stats.comments }} {{ post.stats.comments < 2 ? 'Comment' : 'Comments' }}
          </a>
          <span><i class="bi bi-share"></i> {{ post.stats.shares }} {{ post.stats.shares < 2 ? 'Share' : 'Shares'}}</span>
          <span><i class="bi bi-eye"></i> {{ post.stats.views }} {{ post.stats.views < 2 ? 'View' : 'Views' }} </span>
        </div>

        <!-- Action buttons -->
        <div class="actions-row d-flex gap-2" style="margin-top:2px;">
          <button type="button"
                  class="btn btn-sm devotion-action-btn"
                  [class.btn-primary]="post.likedByCurrentUser"
                  [class.btn-outline-primary]="!post.likedByCurrentUser"
                  (click)="onLike()">
            <i class="bi" [class.bi-hand-thumbs-up-fill]="post.likedByCurrentUser"
               [class.bi-hand-thumbs-up]="!post.likedByCurrentUser"></i>
            {{ post.likedByCurrentUser ? 'Liked' : 'Like' }}
          </button>
          <button type="button" class="btn btn-sm btn-outline-secondary devotion-action-btn"
                  (click)="openComments.emit(post)">
            <i class="bi bi-chat"></i> Comment
          </button>
          <button type="button" class="btn btn-sm btn-outline-success devotion-action-btn"
                  (click)="openShare.emit(post)">
            <i class="bi bi-share"></i> Share
          </button>
        </div>

      </div>
    </div>
  `
})
export class VideoCardComponent implements OnDestroy {
  @Input({ required: true }) post!: FeedItem;
  @Output() openComments = new EventEmitter<FeedItem>();
  @Output() openShare = new EventEmitter<FeedItem>();

  @ViewChild('videoPlayer') videoPlayer?: ElementRef<HTMLVideoElement>;

  videoLoaded = false;
  videoLoading = false;
  videoError = false;
  showFull = false;

  // View tracking state (mirrors JS trackVideoView)
  private watchedSeconds = 0;
  private lastTime = 0;
  private tracking = false;
  private viewRecorded = false;

  private readonly PREVIEW_LIMIT = 400;
  private readonly VIEW_THRESHOLD_SECONDS = 5;

  constructor(
    private socialService: SocialService,
    private authService: AuthService
  ) {}

  get preview(): string {
    if (!this.post.details) return '';
    return this.post.details.length > this.PREVIEW_LIMIT
      ? this.post.details.substring(0, this.PREVIEW_LIMIT)
      : this.post.details;
  }

  get hasMore(): boolean {
    return (this.post.details?.length || 0) > this.PREVIEW_LIMIT;
  }

 /* get authorAvatarUrl(): string {
    if(this.post.oauthImage != null && this.post.oauthImage !== undefined && this.post.oauthImage !== '') {
      return this.post.oauthImage;
    }
    return this.post.authorAvatar
      ? `/api/uploads/profiles/${this.post.authorAvatar}`
      : '/assets/images/dummy.jpg';
  } */
  get authorAvatarUrl(): string {
    const avatar = this.post.authorAvatar;
   /* if(this.post.oauthImage != null && this.post.oauthImage !== undefined && this.post.oauthImage !== '') {
      return this.post.oauthImage;
    }*/
    if (!avatar || avatar === 'dummy.jpg' || avatar === 'null') return `/api/uploads/profiles/dummy.jpg`;
    if (avatar.startsWith('/') || avatar.startsWith('http') || avatar.startsWith('data:')) return avatar;
    return `/api/uploads/profiles/${avatar}`;
  }

  /** Lazy-load video on play button click (mirrors JS loadVideo()) */
  loadVideo(): void {
    this.videoLoading = true;
    this.videoError = false;
    this.videoLoaded = true;
    this.videoLoading = false;
    //this.videoPlayer?.nativeElement.play().catch(() => {});
    const video = this.videoPlayer?.nativeElement;
  if (video) {
    video.muted = false; // Try to unmute on click
    video.play().catch(err => {
      // If blocked, play muted (guaranteed to work)
      video.muted = true;
      video.play();
    });
  }
  }

  onVideoLoaded(): void {
    this.videoLoading = false;
    //this.videoPlayer?.nativeElement.play().catch(() => {});
    const video = this.videoPlayer?.nativeElement;
  if (video) {
    video.muted = false; // Try to unmute on click
    video.play().catch(err => {
      // If blocked, play muted (guaranteed to work)
      video.muted = true;
      video.play();
    });
  }
  } 
 /* onVideoLoaded(): void {
  this.videoLoading = false;
  // Only auto-play on non-touch devices; mobile requires user gesture
  const isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  if (!isMobile) {
    this.videoPlayer?.nativeElement.play().catch(() => {});
  }
  }*/
  onVideoError(): void {
    this.videoLoading = false;
    this.videoError = true;
  }

  retryVideo(): void {
    this.videoError = false;
    this.videoLoaded = false;
    setTimeout(() => this.loadVideo(), 100);
  }

  /** View tracking - mirrors JS trackVideoView() */
  onPlay(): void { this.tracking = true; }
  onPause(): void { this.tracking = false; }

  onTimeUpdate(): void {
    if (!this.tracking || this.viewRecorded) return;
    const video = this.videoPlayer?.nativeElement;
    if (!video) return;

    const current = Math.floor(video.currentTime);
    if (current !== this.lastTime) {
      this.watchedSeconds++;
      this.lastTime = current;

      if (this.watchedSeconds >= this.VIEW_THRESHOLD_SECONDS) {
        this.viewRecorded = true;
        this.socialService.recordView(this.post.id).subscribe({
          next: (res) => {
            if (res.ok) this.post.stats.views = res.count;
          }
        });
      }
    }
  }

  onLike(): void {
    if (!this.authService.isLoggedIn()) return;

    const wasLiked = this.post.likedByCurrentUser;
    this.post.likedByCurrentUser = !wasLiked;
    this.post.stats.likes += wasLiked ? -1 : 1;

    this.socialService.toggleLike(this.post.id, 'video').subscribe({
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

  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (!img.src.endsWith('/assets/images/dummy.jpg')) {
      img.src = '/assets/images/dummy.jpg';
    }
  }

  ngOnDestroy(): void {
    // Pause video on destroy
    this.videoPlayer?.nativeElement?.pause();
  }
}
