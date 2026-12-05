import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeedItem } from '@shared/models';
import { SocialService } from '@shared/services/social.service';
import { AuthService } from '@shared/services/auth.service';
import { TimeAgoPipe } from '@shared/pipes/time-ago.pipe';
//import { SafeHtmlPipe } from '@shared/pipes/safe-html.pipe';
import { SafeHtmlPipe } from "../../pipes/safe-html-pipe";

const FALLBACK_IMG = 'data:image/svg+xml;base64,' + btoa(
  '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="#ddd"/><text x="50" y="55" text-anchor="middle" fill="#999" font-size="14">No Image</text></svg>'
);

@Component({
  selector: 'app-italian-devotion',
  standalone: true,
  imports: [CommonModule, SafeHtmlPipe],
  template: `
    <div class="card shadow-sm devotion-card" [attr.data-id]="post.id" data-type="devotional">
      <div class="card-body">

        <!-- Author meta -->
     <!--   <div class="poster-row">
          <img [src]="authorAvatarUrl" alt="" class="rounded-circle"
               style="width:40px;height:40px;object-fit:cover;"
               (error)="onImgError($event)">
          <div class="author-info">
            <span class="author-name">{{ post.posterName }}</span>
            <small class="author-date">{{ post.datetime | timeAgo:'Posted ':' ago' }}</small>
          </div>
        </div> -->

        <!-- Topic -->
        <h5 class="text-center mb-2"><b>{{ post.topic | uppercase }}</b></h5>

        <!-- Scripture reference -->
       <!-- @if (post.scriptureRef) {
          <p class="scripture-ref mb-2" style="color:green;"><i [innerHTML]="post.scriptureRef "></i></p>
        } -->

        <!-- Devotion date -->
        @if (post.devotionDate) {
          <p class="devotion-date mb-2" style="color:blue;">Date of Mass: {{ post.devotionDate }}</p>
        }
       <!-- @if (post.authorName) {
          <p class="devotion-date mb-2">Written by: {{ post.authorName }}</p>
        } 
      -->
        @if (post.devotionType && post.devotionType !== 'personal') {
          <p class="devotion-date mb-2"> {{ post.devotionType }}</p>
        }
        <!-- Content with read more -->
        <div class="devot-text fs-6 mb-2">
          <span [innerHTML]="(showFull ? post.details : preview) | safeHtml"></span>
          @if (hasMore) {
            <span class="detail-ellipsis" [hidden]="showFull">… </span>
            <button type="button" class="btn btn-link p-0 read-toggle" (click)="toggleReadMore()">
              {{ showFull ? 'Show less' : 'Read more' }}
            </button>
          }
        </div>

        <!-- Post image -->
        @if (post.mediaUrl) {
          <img [src]="devotionImageUrl(post.mediaUrl)" alt="Post image"
               class="img-fluid rounded w-100 h-100 object-fit-cover post-image" style="object-position: top;" loading="lazy"
               (error)="onPostImgError($event)" >
        }

        <!-- Stats row -->
     
           <div class="stats-row d-flex flex-wrap gap-3 text-muted small mb-1">
          <span><i class="bi bi-hand-thumbs-up"></i> {{ post.stats.likes }} {{ post.stats.likes > 1 ? 'Likes' : 'Like'}}</span>
          <a href="javascript:void(0)" class="text-muted text-decoration-none"
             (click)="openComments.emit(post)">
            <i class="bi bi-chat"></i> {{ post.stats.comments }} {{ post.stats.comments > 1 ? 'Comments' : 'Comment' }}
          </a>
          <span><i class="bi bi-share"></i> {{ post.stats.shares }} {{ post.stats.shares > 1 ? 'Shares' : 'Share'}}</span>
          <span><i class="bi bi-eye"></i> {{ post.stats.reads }}  {{ post.stats.reads > 1 ? 'Reads' : 'Read'}}</span>
        </div>

        <!-- Action buttons -->
        <div class="actions-row d-flex gap-2" style="margin-top:2px;">
          <button type="button" class="btn btn-sm devotion-action-btn"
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
export class ItalianDevotionComponent {
  @Input({ required: true }) post!: FeedItem;
  @Output() openComments = new EventEmitter<FeedItem>();
  @Output() openShare = new EventEmitter<FeedItem>();

  showFull = false;
  private readTracked = false;
  private readonly PREVIEW_LIMIT = 400;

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
    const avatar = this.post.authorAvatar;
   /* if(this.post.oauthImage != null && this.post.oauthImage !== undefined && this.post.oauthImage !== '') {
      return this.post.oauthImage;
    }
   console.log('Author avatar:', avatar);
    if (!avatar || avatar === 'dummy.jpg' || avatar === 'null') return `/api/uploads/profiles/dummy.jpg`;
    if (avatar.startsWith('/') || avatar.startsWith('http') || avatar.startsWith('data:')) return avatar;
    return `/api/uploads/profiles/${avatar}`;
  }*/
  get authorAvatarUrl(): string {
    const avatar = this.post.authorAvatar;
   /* if(this.post.oauthImage != null && this.post.oauthImage !== undefined && this.post.oauthImage !== '') {
      return this.post.oauthImage;
    }*/
   console.log('Author avatar:', avatar);
   //console.log('devotion title:', this.post.topic);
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

  /** Toggle Read more AND track read — mirrors PHP markRead() */
  toggleReadMore(): void {
    this.showFull = !this.showFull;
    if (this.showFull) {
      this.markRead();
    }
  }

  /** Record read once — mirrors PHP readOnce Set */
  private markRead(): void {
    if (this.readTracked) return;
    this.readTracked = true;

    this.socialService.recordRead(this.post.id, 'devotional').subscribe({
      next: (res) => {
        if (res.ok) this.post.stats.reads = res.count;
      }
    });
  }

  onLike(): void {
    if (!this.authService.isLoggedIn()) return;

    const wasLiked = this.post.likedByCurrentUser;
    this.post.likedByCurrentUser = !wasLiked;
    this.post.stats.likes += wasLiked ? -1 : 1;

    this.socialService.toggleLike(this.post.id, 'devotional').subscribe({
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
    if (!img.src.startsWith('data:')) img.src = "/api/uploads/profiles/dummy.jpg";
  }

  onPostImgError(event: Event): void {
    (event.target as HTMLImageElement).style.display = 'none';
  }
}
