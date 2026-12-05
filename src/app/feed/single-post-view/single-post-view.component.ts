import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FeedService } from '@shared/services/feed.service';
import { AuthService } from '@shared/services/auth.service';
import { FeedItem } from '@shared/models';
import { DevotionalCardComponent } from '../devotional-card/devotional-card.component';
import { VideoCardComponent } from '../video-card/video-card.component';
import { GeneralCardComponent } from '../general-card/general-card.component';
import { CommentsModalComponent } from '../comments-modal/comments-modal.component';
import { ShareModalComponent } from '../share-modal/share-modal.component';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-single-post-view',
  standalone: true,
  imports: [
    CommonModule,
    DevotionalCardComponent,
    VideoCardComponent,
    GeneralCardComponent,
    CommentsModalComponent,
    ShareModalComponent,
    MatProgressSpinnerModule
  ],
  template: `
    <div class="single-post-wrapper my-3">

      <!-- Back to feed link -->
      <div class="mb-3">
        <button class="btn btn-sm btn-outline-secondary" (click)="goBack()">
          <i class="bi bi-arrow-left"></i> Back to Feed
        </button>
      </div>

      @if (loading) {
        <div class="text-center py-5">
          <mat-spinner diameter="40" class="mx-auto"></mat-spinner>
          <p class="text-muted mt-2">Loading post...</p>
        </div>
      }

      @if (error) {
        <div class="alert alert-danger text-center">
          <i class="bi bi-exclamation-triangle"></i> {{ error }}
          <div class="mt-2">
            <button class="btn btn-sm btn-primary" (click)="goBack()">Go to Feed</button>
          </div>
        </div>
      }

      @if (post) {
        @if (post.postType === 'devotional') {
          <app-devotional-card
            [post]="post"
            (openComments)="openComments($event)"
            (openShare)="openShare($event)"
          />
        } @else if (post.postType === 'general') {
          <app-general-card
            [post]="post"
            (openComments)="openComments($event)"
            (openShare)="openShare($event)"
          />
        } @else if (post.postType === 'video') {
          <app-video-card
            [post]="post"
            (openComments)="openComments($event)"
            (openShare)="openShare($event)"
          />
        }
      }
    </div>

    <!-- Comments Modal -->
    <app-comments-modal
      [visible]="commentsModalVisible"
      [postId]="commentsPostId"
      [postType]="commentsPostType"
      [post]="commentsPost"
      (closed)="commentsModalVisible = false"
      (commentAdded)="onCommentAdded($event)"
      (shareRequested)="onShareFromModal($event)"
    />

    <!-- Share Modal -->
    <app-share-modal
      [visible]="shareModalVisible"
      [post]="sharePost"
      (closed)="shareModalVisible = false"
      (shared)="onShared($event)"
    />
  `,
  styles: [`
    .single-post-wrapper {
      max-width: 70%;
      margin-left: auto;
      margin-right: auto;
    }
    @media (max-width: 768px) {
      .single-post-wrapper {
        max-width: 100%;
        padding-left: 0.5rem;
        padding-right: 0.5rem;
      }
    }
  `]
})
export class SinglePostViewComponent implements OnInit {
  post: FeedItem | null = null;
  loading = false;
  error = '';

  // Comments modal
  commentsModalVisible = false;
  commentsPostId = 0;
  commentsPostType = '';
  commentsPost: FeedItem | null = null;

  // Share modal
  shareModalVisible = false;
  sharePost: FeedItem | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private feedService: FeedService,
    public auth: AuthService
  ) {}

  ngOnInit(): void {
    this.route.data.subscribe(data => {
      const postType = data['postType'] as string;
      this.route.params.subscribe(params => {
        const id = +params['id'];
        if (postType && id) {
          this.loadPost(postType, id);
        } else {
          this.error = 'Invalid post URL.';
        }
      });
    });
  }

  private loadPost(postType: string, id: number): void {
    this.loading = true;
    this.error = '';

    this.feedService.getPostByTypeAndId(postType, id).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success && res.data) {
          this.post = res.data;
        } else {
          this.error = 'Post not found.';
        }
      },
      error: (err) => {
        this.loading = false;
        this.error = err?.error?.message || 'Failed to load post.';
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/feed']);
  }

  openComments(post: FeedItem): void {
    this.commentsPostId = post.id;
    this.commentsPostType = post.postType;
    this.commentsPost = post;
    this.commentsModalVisible = true;
  }

  openShare(post: FeedItem): void {
    this.sharePost = post;
    this.shareModalVisible = true;
  }

  onShareFromModal(post: FeedItem): void {
    this.sharePost = post;
    this.shareModalVisible = true;
  }

  onCommentAdded(event: { postId: number; postType: string; count: number }): void {
    if (this.commentsPost
        && this.commentsPost.id === event.postId
        && this.commentsPost.postType === event.postType) {
      this.commentsPost.stats.comments = event.count;
    }
  }

  onShared(postIdentifier: { postId: number; postType: string; count: number }): void {
    if (this.post
        && this.post.id === postIdentifier.postId
        && this.post.postType === postIdentifier.postType) {
      this.post.stats.shares = postIdentifier.count;
    }
  }
}
