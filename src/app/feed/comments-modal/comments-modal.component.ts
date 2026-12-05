import {
  Component, Input, Output, EventEmitter,
  OnChanges, SimpleChanges, OnDestroy,
  ViewChild, ElementRef, AfterViewChecked
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CommentService } from '@shared/services/comment.service';
import { SocialService } from '@shared/services/social.service';
import { AuthService } from '@shared/services/auth.service';
import { CommentResponse, FeedItem } from '@shared/models';
import { TimeAgoPipe } from '@shared/pipes/time-ago.pipe';
import { SafeHtmlPipe } from '../../pipes/safe-html-pipe';

const FALLBACK_IMG = 'data:image/svg+xml;base64,' + btoa(
  '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="#ddd"/><text x="50" y="55" text-anchor="middle" fill="#999" font-size="14">No Image</text></svg>'
);

@Component({
  selector: 'app-comments-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, TimeAgoPipe, SafeHtmlPipe],
  template: `
    @if (visible) {
      <div class="modal-backdrop fade show" style="z-index:1040;" (click)="close()"></div>
      <div class="modal fade show d-block" tabindex="-1" style="z-index:1045;" (click)="close()">
        <div class="modal-dialog modal-dialog-scrollable comments-modal-dialog" (click)="$event.stopPropagation()">
          <div class="modal-content">
            <div class="modal-header">
              <h6 class="modal-title">
                <i class="bi bi-chat"></i> Comments
              </h6>
              <button type="button" class="btn-close" (click)="close()"></button>
            </div>

            <div class="modal-body">

              <!-- ===== FULL POST PAYLOAD (mirrors PHP renderHiddenPayload) ===== -->
              @if (post) {
                <div class="mb-3">

                  <!-- Author row -->
                  <div class="poster-row mb-1">
                    <img [src]="getAvatarUrl(post.authorAvatar)" alt=""
                         class="rounded-circle"
                         style="width:40px;height:40px;object-fit:cover;"
                         (error)="onImgError($event)">
                    <div class="author-info">
                      <div class="fw-semibold">{{ post.posterName }}</div>
                      <small class="text-muted">{{ post.datetime | timeAgo:'Posted ':' ago' }}</small>
                    </div>
                  </div>

                  <!-- Topic -->
                  <h6 class="text-center mb-2"><b>{{ post.topic | uppercase }}</b></h6>

                  <!-- Scripture reference -->
                  @if (post.scriptureRef) {
                    <p class="mb-2 fs-6" style="color:green;">
                      <i [innerHTML]="post.scriptureRef "></i>
                    </p>
                  }

                  <!-- Devotion date -->
                  @if (post.devotionDate) {
                    <p class="mb-2 fs-6" style="color:blue;">Devotion Date: {{ post.devotionDate }}</p>
                  }
                  @if (post.authorName && post.postType === 'devotional') {
                   <p class="devotion-date mb-2">Written by: {{ post.authorName }}</p>
                  }
                   @if (post.authorName && post.postType === 'video') {
                   <p class="devotion-date mb-2">Speaker: {{ post.authorName }}</p>
                  }
                  @if (post.devotionType && post.devotionType !== 'personal') {
                    <p class="devotion-date mb-2">{{ post.devotionType }}</p>
                  }
                  <!-- Full details (NO truncation) -->
                  <div class="mb-2 fs-6" [innerHTML]="post.details | safeHtml"></div>

                  <!-- Media: image for devotionals -->
                  @if (post.postType === 'devotional' && post.mediaUrl) {
                    <img [src]="devotionImageUrl(post.mediaUrl)"
                         class="img-fluid rounded w-100 h-100 object-fit-cover post-image" style="object-position: top;"
                         alt="Post image"
                         (error)="onPostImgError($event)">
                  }

                  <!-- Media: video for videos -->
                  @if (post.postType === 'video' && post.mediaUrl) {
                    <div class="mt-2 mb-2" style="background:#000;border-radius:8px;overflow:hidden;">
                    <div class="video-inner">
                    @if (!modalVideoLoaded) {
                        <!-- Play overlay with thumbnail -->
                        <div (click)="loadVideo()"
                             style="cursor:pointer;position:relative;aspect-ratio:16/9;overflow:hidden;">
                          @if (post.thumbnailUrl) {
                            <img [src]="post.thumbnailUrl"
                                 alt="Thumbnail"
                                 style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;">
                          } @else {
                            <div style="width:100%;height:100%;background:#222;"></div>
                          }
                          <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:60px;height:60px;background:rgba(255,255,255,0.85);border-radius:50%;display:flex;align-items:center;justify-content:center;">
                            <i class="bi bi-play-fill" style="font-size:30px;color:#333;margin-left:4px;"></i>
                          </div>
                        </div>
                      }

                        <video #videoPlayer
                        controls
                        playsinline
                        preload="metadata"
                        style="width:100%;height:100%;object-fit:contain;"
                      [style.display]="videoVisible ? 'block' : 'none'"

                        (error)="onVideoError()"
                        (play)="onPlay()"
                        (pause)="onPause()"
                        (timeupdate)="onTimeUpdate()"

                        display="none"
                        >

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
                  }

        <!-- Images: single image OR slideshow -->
         @if (post.postType === 'general' && post.imageUrls?.length) {
        @if (post.imageUrls?.length === 1) {
          <img [src]="imageUrls[0]" alt="Post image"
               class="img-fluid rounded mt-2 mb-2 post-image" loading="lazy"
               (error)="onPostImgError($event)">
        }

        @if (imageUrls.length > 1) {
          <div class="slideshow mt-2 mb-2">
            <div class="slide-container">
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
              @for (url of post.imageUrls; track $index) {
                <span class="dot" [class.active]="$index === currentSlide"
                      (click)="goToSlide($index)"></span>
              }
            </div>
          </div>
        }
      }
                  <!-- Stats row -->
                  <div class="stats-row d-flex flex-wrap gap-3 text-muted small mb-1">
                    <span><i class="bi bi-hand-thumbs-up"></i> {{ post.stats.likes }} {{ post.stats.likes < 2 ? 'Like' : 'Likes' }} </span>
                    <span><i class="bi bi-chat"></i> {{ post.stats.comments }} {{ post.stats.comments < 2 ? 'Comment' : 'Comments' }}</span>
                    <span><i class="bi bi-share"></i> {{ post.stats.shares }} {{ post.stats.shares < 2 ? 'Share' : 'Shares'}}</span>
                    @if (post.postType === 'devotional') {
                      <span><i class="bi bi-eye"></i> {{ post.stats.reads }} {{ post.stats.reads < 2 ? 'Read' : 'Reads' }} </span>
                    }
                    @if (post.postType === 'video' || post.postType === 'general') {
                      <span><i class="bi bi-eye"></i> {{ post.stats.views }} {{ post.stats.views < 2 ? 'View' : 'Views' }} </span>
                    }
                  </div>

                  <!-- Like / Share buttons -->
                  <div class="d-flex gap-2 mt-2 mb-2">
                    <button type="button"
                            class="btn btn-sm devotion-action-btn"
                            [class.btn-primary]="post.likedByCurrentUser"
                            [class.btn-outline-primary]="!post.likedByCurrentUser"
                            (click)="onModalLike()">
                      <i class="bi"
                         [class.bi-hand-thumbs-up-fill]="post.likedByCurrentUser"
                         [class.bi-hand-thumbs-up]="!post.likedByCurrentUser"></i>
                      {{ post.likedByCurrentUser ? 'Liked' : 'Like' }}
                    </button>
                    <button type="button"
                            class="btn btn-sm btn-outline-success devotion-action-btn"
                            (click)="onModalShare()">
                      <i class="bi bi-share"></i> Share
                    </button>
                  </div>

                  <hr class="my-2">
                </div>
              }

              <!-- New comments banner -->
              @if (hasNewComments) {
                <div class="new-comments-banner" (click)="loadNewComments()">
                  <i class="bi bi-arrow-up-circle"></i> Load new comments
                </div>
              }

              <!-- ===== COMMENT FORM ===== -->
              @if (auth.isLoggedIn()) {
                <form (ngSubmit)="submitComment()" class="vstack gap-2 mb-3">
                  <div class="d-flex gap-2">
                    <img [src]="currentUserAvatar" alt=""
                         class="rounded-circle"
                         style="width:32px;height:32px;object-fit:cover;"
                         (error)="onImgError($event)">
                    <textarea class="form-control form-control-sm"
                              [(ngModel)]="commentText" name="text"
                              rows="2" placeholder="Write a comment..."
                              maxlength="1000" required></textarea>
                  </div>
                  <div class="d-flex justify-content-end">
                    <button type="submit"
                            class="btn btn-sm btn-primary devotion-action-btn"
                            [disabled]="!commentText.trim() || submitting">
                      {{ submitting ? 'Posting...' : 'Post comment' }}
                    </button>
                  </div>
                </form>
              } @else {
                <div class="alert alert-info small">
                  <a href="/login" class="text-decoration-none">Login</a> to post a comment or like.
                </div>
              }

              <!-- ===== COMMENTS LIST ===== -->
              @if (loadingComments) {
                <div class="text-center py-3">
                  <div class="spinner-border spinner-border-sm text-primary"></div>
                </div>
              }

              @for (comment of comments; track comment.id) {
                <div class="border rounded small comment-row p-2 mb-2">
                  <div class="d-flex gap-2 align-items-start">
                    <img [src]="getAvatarUrl(comment.userAvatar)" alt=""
                         class="rounded-circle"
                         style="width:40px;height:40px;object-fit:cover;"
                         (error)="onImgError($event)">
                    <div class="flex-grow-1">
                      <div class="d-flex align-items-center gap-2 flex-wrap">
                        <span class="fw-semibold fs-6 text-dark">{{ comment.userName }}</span>
                        <small class="text-muted">{{ comment.createdAt | timeAgo:'Posted ':' ago' }}</small>
                      </div>
                      <div class="mt-1" [innerHTML]="comment.content | safeHtml"></div>
                    </div>
                  </div>
                </div>
              }

              @if (!loadingComments && comments.length === 0) {
                <p class="text-center text-muted small">No comments yet. Be the first!</p>
              }

              @if (hasMoreComments) {
                <div class="text-center mt-2">
                  <button class="btn btn-link btn-sm" (click)="loadMoreComments()">
                    Load older comments
                  </button>
                </div>
              }
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .comments-modal-dialog {
      max-width: 70% !important;
      margin: 1.75rem auto;
    }
    @media (max-width: 768px) {
      .comments-modal-dialog {
        max-width: 100% !important;
        margin: 0;
      }
      .comments-modal-dialog .modal-content {
        border-radius: 0;
        min-height: 100vh;
      }
    }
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

    /* New comments banner */
    .new-comments-banner {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 8px 14px;
      margin-bottom: 10px;
      background: #e8f5e9;
      color: #2e7d32;
      border: 1px solid #c8e6c9;
      border-radius: 8px;
      font-size: 0.84rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
      animation: fadeSlideDown 0.3s ease;
    }
    .new-comments-banner:hover {
      background: #c8e6c9;
      transform: translateY(-1px);
    }
    @keyframes fadeSlideDown {
      from { opacity: 0; transform: translateY(-8px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class CommentsModalComponent implements OnChanges, AfterViewChecked, OnDestroy {
  @Input() visible = false;
  @Input() postId = 0;
  @Input() postType = '';
  @Input() post: FeedItem | null = null;
  @Output() closed = new EventEmitter<void>();
  @Output() commentAdded = new EventEmitter<{ postId: number; postType: string; count: number }>();
  @Output() shareRequested = new EventEmitter<FeedItem>();

  @ViewChild('modalVideo') modalVideoRef!: ElementRef<HTMLVideoElement>;

  comments: CommentResponse[] = [];
  commentText = '';
  loadingComments = false;
  submitting = false;
  currentSlide = 0;
  private viewTracked = false;
  private focusTimer: any = null;
  private focusStartTime = 0;
  private accumulatedFocusMs = 0;
  private observer?: IntersectionObserver;
  hasMoreComments = false;
  modalVideoLoaded = false;
  private currentPage = 0;
  private readTracked = false;
  private pendingVideoLoad = false;
   private readonly VIEW_THRESHOLD_MS = 10000; // 10 seconds
     // View tracking state (mirrors JS trackVideoView)
  private watchedSeconds = 0;
  private lastTime = 0;
  private tracking = false;
  private viewRecorded = false;
  videoLoaded = false;
  videoLoading = false;
  videoError = false;
  private readonly PREVIEW_LIMIT = 400;
  private readonly VIEW_THRESHOLD_SECONDS = 5;
  videoVisible = false;

  // New comments polling
  hasNewComments = false;
  private commentPollTimer: any = null;
  private readonly COMMENT_POLL_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes


@ViewChild('videoPlayer') videoPlayer?: ElementRef<HTMLVideoElement>;
  constructor(
    private commentService: CommentService,
    private socialService: SocialService,
    public auth: AuthService
  ) {}

  get currentUserAvatar(): string {
    const img = this.auth.currentUser()?.profileImage;
    if (!img || img === 'dummy.jpg') return `/api/uploads/profiles/dummy.jpg`;
    if (img.startsWith('/') || img.startsWith('http') || img.startsWith('data:')) return img;
    return `/api/uploads/profiles/${img}`;
  }
 /** Lazy-load video on play button click (mirrors JS loadVideo()) */
  loadVideo(): void {
    this.videoLoading = true;
    this.videoError = false;
    this.videoLoaded = true;
    this.modalVideoLoaded = true;
    this.videoLoading = false;
    this.videoPlayer?.nativeElement.play().catch(() => {});
  }

  onVideoLoaded(): void {
    this.videoLoading = false;
    this.videoPlayer?.nativeElement.play().catch(() => {});
  }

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
  onPlay(): void { this.tracking = true; this.videoVisible = true;}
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
        if (this.post) this.socialService.recordView(this.post.id).subscribe({
          next: (res) => {
            if (res.ok && this.post) this.post.stats.views = res.count;
          }
        });
      }
    }
  }
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['visible'] && this.visible && this.postId) {
      this.comments = [];
      this.currentPage = 0;
      this.modalVideoLoaded = false;
      this.pendingVideoLoad = false;
      this.readTracked = false;
      this.hasNewComments = false;
      this.loadComments();
      this.startCommentPolling();

      // Track read for devotionals when modal opens
      if (this.postType === 'devotional') {
        this.readTracked = true;
        this.socialService.recordRead(this.postId, 'devotional').subscribe({
          next: (res) => {
            if (res.ok && this.post) this.post.stats.reads = res.count;
          }
        });
      }
    }

    // Stop polling when modal closes
    if (changes['visible'] && !this.visible) {
      this.stopCommentPolling();
    }
  }

  ngOnDestroy(): void {
    this.stopCommentPolling();
  }

  // ==================== Comment Polling ====================

  private startCommentPolling(): void {
    this.stopCommentPolling();
    this.commentPollTimer = setInterval(() => this.checkForNewComments(), this.COMMENT_POLL_INTERVAL_MS);
  }

  private stopCommentPolling(): void {
    if (this.commentPollTimer) {
      clearInterval(this.commentPollTimer);
      this.commentPollTimer = null;
    }
  }

  /**
   * Check if there are newer comments than what we currently have.
   * Fetch page 0 size 1 and compare the top comment's id.
   */
  private checkForNewComments(): void {
    if (!this.visible || !this.postId) return;

    this.commentService.getComments(this.postId, this.postType, 0, 1).subscribe({
      next: (res) => {
        if (res.success && res.data && res.data.content.length > 0) {
          const latestComment = res.data.content[0];
          const currentTopComment = this.comments.length > 0 ? this.comments[0] : null;

          if (currentTopComment && latestComment.id !== currentTopComment.id) {
            this.hasNewComments = true;
          }
        }
      }
    });
  }

  /** User clicked "Load new comments" — refresh all comments */
  loadNewComments(): void {
    this.hasNewComments = false;
    this.comments = [];
    this.currentPage = 0;
    this.loadComments();
  }

get imageUrls(): string[] {
    if (this.post?.postType==='general' && !this.post.mediaUrl) return [];
    // If it's a JSON array string like ["/api/uploads/images/xxx.jpg",...]
    if (this.post?.mediaUrl &&this.post?.postType==='general' && this.post.mediaUrl.startsWith('[')) {
      try { return JSON.parse(this.post.mediaUrl); } catch { return []; }
    }
    // Single image URL
   if(this.post?.mediaUrl) return [this.post.mediaUrl];
    return [];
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
 /** Interactions that also count as a view */
  private triggerViewOnInteraction(): void {
    if (!this.viewTracked) this.recordView();
  }
  private recordView(): void {
    if (this.viewTracked) return;
    this.viewTracked = true;
    this.pauseFocusTimer();
    if (this.post) this.socialService.recordView(this.post.id, 'general').subscribe({
      next: (res) => {
        if (res.ok && this.post) this.post.stats.views = res.count;
      }
    });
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

  ngAfterViewChecked(): void {
  }

  loadComments(): void {
    this.loadingComments = true;
    this.commentService.getComments(this.postId, this.postType, this.currentPage)
      .subscribe({
        next: (res) => {
          if (res.success && res.data) {
            this.comments = [...this.comments, ...res.data.content];
            this.hasMoreComments = !res.data.last;
          }
          this.loadingComments = false;
        },
        error: () => { this.loadingComments = false; }
      });
  }

  loadMoreComments(): void {
    this.currentPage++;
    this.loadComments();
  }

  submitComment(): void {
    if (!this.commentText.trim()) return;
    this.submitting = true;

    this.commentService.addComment({
      postId: this.postId,
      postType: this.postType,
      content: this.commentText.trim()
    }).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.comments.unshift(res.data);
          this.commentText = '';
          this.hasNewComments = false; // clear banner since we just added one
          this.commentAdded.emit({
            postId: this.postId,
            postType: this.postType,
            count: this.comments.length
          });
        }
        this.submitting = false;
      },
      error: () => { this.submitting = false; }
    });
  }

  onModalLike(): void {
    if (!this.post || !this.auth.isLoggedIn()) return;

    const wasLiked = this.post.likedByCurrentUser;
    this.post.likedByCurrentUser = !wasLiked;
    this.post.stats.likes += wasLiked ? -1 : 1;

    this.socialService.toggleLike(this.post.id, this.post.postType).subscribe({
      next: (res) => {
        if (this.post) {
          this.post.stats.likes = res.count;
          this.post.likedByCurrentUser = res.toggled;
        }
      },
      error: () => {
        if (this.post) {
          this.post.likedByCurrentUser = wasLiked;
          this.post.stats.likes += wasLiked ? 1 : -1;
        }
      }
    });
  }

  onModalShare(): void {
    if (this.post) {
      this.shareRequested.emit(this.post);
    }
  }

  loadModalVideo(): void {
    this.modalVideoLoaded = true;
  }

  getAvatarUrl(avatar: string): string {
    if (!avatar || avatar === 'dummy.jpg' || avatar === 'null') return `/api/uploads/profiles/dummy.jpg`;
    if (avatar.startsWith('/') || avatar.startsWith('http') || avatar.startsWith('data:')) return avatar;
    return `/api/uploads/profiles/${avatar}`;
  }
devotionImageUrl(imagePath: string): string {
    if (imagePath.startsWith('/') || imagePath.startsWith('http') || imagePath.startsWith('data:')) {
      return imagePath;
    }
    return `/api/uploads/images/${imagePath}`;
  }
  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (!img.src.startsWith('data:')) img.src = `/api/uploads/profiles/dummy.jpg`;
  }

  onPostImgError(event: Event): void {
    (event.target as HTMLImageElement).style.display = 'none';
  }

  close(): void {
    try { this.modalVideoRef?.nativeElement?.pause(); } catch {}
    this.modalVideoLoaded = false;
    this.pendingVideoLoad = false;
    this.stopCommentPolling();
    this.hasNewComments = false;
    this.closed.emit();
  }
}
