import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { FeedService } from '@shared/services/feed.service';
import { AuthService } from '@shared/services/auth.service';
import { FeedItem, Page } from '@shared/models';
import { DevotionalCardComponent } from '../devotional-card/devotional-card.component';
import { VideoCardComponent } from '../video-card/video-card.component';
import { CommentsModalComponent } from '../comments-modal/comments-modal.component';
import { ShareModalComponent } from '../share-modal/share-modal.component';
import { CreatePostComponent } from '../create-post/create-post.component';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { GeneralCardComponent } from '../general-card/general-card.component';
import { PostService } from '@app/shared/services/post.service';
import { IgboDevotionComponent } from '../igbo-devotion/igbo-devotion.component';
import { ItalianDevotionComponent } from '../italian-devotion/italian-devotion.component';
import { EnglishDevotionComponent } from '../english-devotion/english-devotion.component';
// GeneralCardComponent, VideoCardComponent,
@Component({
  selector: 'app-feed-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    GeneralCardComponent,
    VideoCardComponent,
    IgboDevotionComponent,
    ItalianDevotionComponent,
    EnglishDevotionComponent,
    CommentsModalComponent,
    ShareModalComponent,
    CreatePostComponent,
    MatProgressSpinnerModule,
    MatButtonToggleModule,
    DevotionalCardComponent
],
  template: `
    <div class="my-3 devotion-wrapper">

      <!-- chosen tabs (mirrors PHP chosen=1,2,3) -->
      <div class="feed-chosen mb-3">
        <mat-button-toggle-group [value]="currentChosen"
                                  (change)="onChosenChange($event.value)">
        <!-- <mat-button-toggle value="all">
            <i class="bi bi-grid"></i> All
          </mat-button-toggle> -->
          <mat-button-toggle value="devotionals-igbo">
            <i class="bi bi-journal-text"></i>Igbo Readings
          </mat-button-toggle>
           <mat-button-toggle value="devotionals-italian">
            <i class="bi bi-play-circle"></i> Italian Readings
          </mat-button-toggle>
          <mat-button-toggle value="devotionals-english">
            <i class="bi bi-pencil-square"></i>English Readings
          </mat-button-toggle>  
        </mat-button-toggle-group>
      </div>

      <!-- CREATE POST (only shown when logged in) -->
      <app-create-post (postCreated)="onPostCreated()" />
      <!--    -->
      @if(isAdmin){
        <div class="create-bar">
          <button class="create-btn bg-success" [disabled]="false" (click)="toggleForm()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Set Verse of the Day
        </button>
      
        </div>

        @if(showForm){
          <div class="form-panel">
           
            <div class="form-header">
            <h4>Choose Verse of the Day</h4>
             <button class="close-btn" (click)="showForm = false" title="Close">&times;</button>
            </div>
            <form (ngSubmit)="submitVerse()" class="post-form">
              <div class="field">
                <label>Date <span class="req">*</span></label>
                <input type="date" [(ngModel)]="dev.dateOfVerse" name="dateOfVerse" required>
              </div>
               <div class="field">
                <label>Bible Verse <span class="req">*</span></label>
                <div class="scripture-picker">
                  <select [(ngModel)]="sc.testamentId" name="testamentId" (change)="loadBooks()" required>
                    <option [ngValue]="0">-- Testament --</option>
                    <option [ngValue]="1">Old Testament</option>
                    <option [ngValue]="2">New Testament</option>
                  </select>
                  <select [(ngModel)]="sc.bookId" name="bookId" (change)="loadChapters()"
                          [disabled]="!sc.books.length" required>
                    <option [ngValue]="0">-- Book --</option>
                    @for (b of sc.books; track b.id) {
                      <option [ngValue]="b.id">{{ b.bookName }}</option>
                    }
                  </select>
                  <select [(ngModel)]="sc.chapter" name="chapter" (change)="loadVerses()"
                          [disabled]="!sc.chapters.length" required>
                    <option [ngValue]="0">-- Chapter --</option>
                    @for (ch of sc.chapters; track ch) {
                      <option [ngValue]="ch">{{ ch }}</option>
                    }
                  </select>
                  <select [(ngModel)]="sc.verseId" name="verseId" [disabled]="!sc.verses.length" required>
                    <option [ngValue]="0">-- Verse --</option>
                    @for (v of sc.verses; track v.id) {
                      <option [ngValue]="v.id">{{ v.verse }}: {{ (v.text || '').slice(0, 80) }}{{ (v.text || '').length > 80 ? '...' : '' }}</option>
                    }
                  </select>
                </div>
              </div>
              <button type="submit" class="submit-btn"[disabled]="submitting">
                @if (submitting) { <span class="spinner"></span> Posting... }
                @else { Submit Verse }
              </button>
            </form>
          </div>
        }
      }
      <!-- New posts banner -->
      @if (hasNewPosts) {
        <div class="new-posts-banner" (click)="loadNewPosts()">
          <i class="bi bi-arrow-up-circle"></i> Load new posts
        </div>
      }

      @if (loading && feedItems.length === 0) {
        <div class="text-center py-5">
          <mat-spinner diameter="40" class="mx-auto"></mat-spinner>
          <p class="text-muted mt-2">Loading feed...</p>
        </div>
      }

      @if (!loading && feedItems.length === 0) {
        <div class="alert alert-info text-center">NO NEW UPDATES YET</div>
      }

      <!-- Feed items -->
       <div class="card shadow-sm devotion-card"  data-type="devotional">
      <div class="card-body">
        <h4 class="card-title scripture-title mb-3" style="color:#1B3A5C;">Verse of the Day</h4>
        <p class="scripture-ref mb-2" style="color:purple;"> <b [innerHTML]="verseText"></b></p>
      </div>
       </div>
      @for (item of feedItems; track item.id + '-' + item.postType) {

       <!-- @if (item.postType === 'devotional') {
          <app-devotional-card
            [post]="item"
            (openComments)="openComments($event)"
            (openShare)="openShare($event)"
          />
        } -->

        @if (item.postType === 'devotional' && item.devotionType === 'Catholic Mass Readings in Igbo') {
          <app-igbo-devotion
            [post]="item"
            (openComments)="openComments($event)"
            (openShare)="openShare($event)"
          />
        } 
         @else if (item.postType === 'devotional' && item.devotionType === "Messa del giorno (Italian Mass Readings)" ) {
          <app-italian-devotion
            [post]="item"
            (openComments)="openComments($event)"
            (openShare)="openShare($event)"
          />
        } 
         @else if (item.postType === 'devotional' && item.devotionType === 'Catholic Mass Readings in English') {
          <app-english-devotion
            [post]="item"
            (openComments)="openComments($event)"
            (openShare)="openShare($event)"
          />
        } 
        @else if (item.postType === 'general') {
          <app-general-card
            [post]="item"
            (openComments)="openComments($event)"
            (openShare)="openShare($event)"
          />
        } @else if (item.postType === 'video' ){
          <app-video-card
            [post]="item"
            (openComments)="openComments($event)"
            (openShare)="openShare($event)"
          />
        } 
       
      }

      <!-- Load more -->
      @if (!isLastPage && feedItems.length > 0) {
        <div class="text-center py-3">
          <button class="btn btn-outline-primary" (click)="loadMore()" [disabled]="loading">
            @if (loading) {
              <span class="spinner-border spinner-border-sm me-1"></span>
            }
            Load More
          </button>
        </div>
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
    .devotion-wrapper {
      max-width: 70%;
      margin-left: auto;
      margin-right: auto;
    }
    @media (max-width: 768px) {
      .devotion-wrapper {
        max-width: 100%;
        padding-left: 0.5rem;
        padding-right: 0.5rem;
      }
    }
    
    .spinner { width:16px; height:16px; border:2px solid rgba(255,255,255,0.3); border-top-color:#fff; border-radius:50%; animation:spin .7s linear infinite; }
    .submit-btn {
      display: flex; align-items: center; justify-content: center; gap: 6px;
      width: 100%; padding: 12px; background: #1B3A5C; color: #fff; border: none;
      border-radius: 8px; font-size: 0.92rem; font-weight: 600; cursor: pointer; transition: all 0.2s;
    }
    .submit-btn:hover:not(:disabled) { background: #14304D; }
    .submit-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .field { margin-bottom: 14px; }
    .field label { display: block; font-size: 0.85rem; font-weight: 600; margin-bottom: 5px; color: #333; }
    .req { color: #c62828; }
    .field input[type="text"], .field input[type="date"], .field textarea, .field select {
      width: 100%; padding: 10px 12px; border: 1.5px solid #d0d0d0; border-radius: 8px;
      font-size: 0.9rem; font-family: inherit; outline: none; transition: border-color 0.2s;
      box-sizing: border-box; background: #fafafa;
    }
    @media (max-width: 480px) {
      .create-bar { flex-direction: column; }
      .create-btn { width: 100%; justify-content: center; }
    }
     .scripture-picker { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .scripture-picker select { font-size: 0.84rem; }
    @media (max-width: 480px) { .scripture-picker { grid-template-columns: 1fr; } }
    .field input:focus, .field textarea:focus, .field select:focus { border-color: #1B3A5C; background: #fff; }
.create-bar {
      display: flex; gap: 10px; align-items: center; padding: 12px 16px;
      background: #fff; border-radius: 10px; margin-bottom: 16px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.06); border: 1px solid #e8e8e8;
    }
      .create-btn {
      display: flex; align-items: center; gap: 6px; padding: 10px 18px;
      background: #1B3A5C; color: #fff; border: none; border-radius: 8px;
      font-weight: 600; font-size: 0.88rem; cursor: pointer; transition: all 0.2s; white-space: nowrap;
    }
    .form-panel {
      background: #fff; border-radius: 10px; padding: 20px; margin-bottom: 16px;
      box-shadow: 0 2px 12px rgba(0,0,0,0.08); border: 1px solid #e0e0e0;
      animation: slideDown 0.3s ease;
    }
    
    .form-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .form-header h4 { margin: 0; color: #1B3A5C; font-size: 1.1rem; }
    /* New posts banner */
    .new-posts-banner {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 10px 16px;
      margin-bottom: 12px;
      background: linear-gradient(135deg, #e8f0fe, #d4e4fc);
      color: #1B3A5C;
      border: 1px solid #b8d4f0;
      border-radius: 10px;
      font-size: 0.9rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
      animation: slideDown 0.3s ease;
    }
     .close-btn { background:none; border:none; font-size:1.5rem; cursor:pointer; color:#999; padding:0 4px; }
    .new-posts-banner:hover {
      background: linear-gradient(135deg, #d4e4fc, #b8d4f0);
      transform: translateY(-1px);
      box-shadow: 0 2px 8px rgba(27, 58, 92, 0.15);
    }
    @keyframes slideDown {
      from { opacity: 0; transform: translateY(-10px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class FeedListComponent implements OnInit, OnDestroy {
  feedItems: FeedItem[] = [];
  currentChosen = 'devotional';
  currentPage = 0;
  pageSize = 20;
  isLastPage = false;
  loading = false;
  verseChosen = false;
  showForm = false;
  submitting = false;
  dev: any = {
    dateOfVerse: '',
  };
  verseText = '';
  sc: any = {
    testamentId: 0,
    bookId: 0,
    chapter: 0,
    verseId: 0,
    books: [] as any[],
    chapters: [] as number[],
    verses: [] as any[],
  };

  // New posts polling
  hasNewPosts = false;
  private pollTimer: any = null;
  private readonly POLL_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

  // Comments modal state
  commentsModalVisible = false;
  commentsPostId = 0;
  commentsPostType = '';
  commentsPost: FeedItem | null = null;

  // Share modal state
  shareModalVisible = false;
  sharePost: FeedItem | null = null;
  isAdmin = false;

  constructor(
    private feedService: FeedService,
    public auth: AuthService,
    private route: ActivatedRoute,
    private postSvc: PostService
  ) {
    const user = this.auth.currentUser();
  this.isAdmin = user?.userType === 'admin';
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      const chosen = params['chosen'] || 'devotional';
      if (chosen !== this.currentChosen) {
        this.currentChosen = chosen;
        this.feedItems = [];
        this.currentPage = 0;
        this.isLastPage = false;
      }
      this.loadFeed();
    });

    // Start polling for new posts
    this.startPolling();
    // Check and retrieve verse of the day  for any user if already set - this is to ensure that if admin has set verse of the day, it will be reflected in the feed without needing to refresh the page
    this.postSvc.getVerseOfTheDay().subscribe({
      next: res => {
        if (res.success && res.data) {
          this.verseChosen = true;
          this.verseText = res.data.verseText;
        }
      }
    });
  }

  ngOnDestroy(): void {
    this.stopPolling();
  }
  toggleForm(): void { this.showForm = !this.showForm;  }

  private startPolling(): void {
    this.stopPolling();
    this.pollTimer = setInterval(() => this.checkForNewPosts(), this.POLL_INTERVAL_MS);
  }

  private stopPolling(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  /**
   * Check if there are newer posts than the first item in our current feed.
   * We fetch page 0 with size 1 and compare the top item's id.
   */
  private checkForNewPosts(): void {
    this.feedService.getFeed(this.currentChosen, 0, 1).subscribe({
      next: (res) => {
        if (res.success && res.data && res.data.content.length > 0) {
          const latestItem = res.data.content[0];
          const currentTopItem = this.feedItems.length > 0 ? this.feedItems[0] : null;

          if (currentTopItem) {
            // Compare: if the latest post id is different from what we have at the top
            const isNew = latestItem.id !== currentTopItem.id
                       || latestItem.postType !== currentTopItem.postType;
            if (isNew) {
              this.hasNewPosts = true;
            }
          }
        }
      }
    });
  }
submitVerse(): void {
    if (!this.dev.dateOfVerse || !this.sc.testamentId || !this.sc.bookId || !this.sc.chapter || !this.sc.verseId) {
      return;
    }
     const data: any = {
      dateOfVerse: this.dev.dateOfVerse,
      verseId: this.sc.verseId,
    };
    this.submitting = true;
    this.postSvc.setVerseOfTheDay(data)
      .subscribe({
        next: res => {
          if (res.success) {
            alert('Verse of the Day set successfully!');
            this.verseChosen = true;
            this.showForm = false;
            this.onPostCreated(); // Refresh feed to show new verse post
          } else {
            alert('Failed to set Verse of the Day. Please try again.');
          }
          this.submitting = false;
        },
        error: () => {
          alert('An error occurred while setting the Verse of the Day.');
          this.submitting = false;
        }   }); }
  /** User clicked "Load new posts" — refresh the entire feed */
  loadNewPosts(): void {
    this.hasNewPosts = false;
    this.feedItems = [];
    this.currentPage = 0;
    this.isLastPage = false;
    this.loadFeed();
  }

  loadFeed(): void {
    this.loading = true;
    this.feedService.getFeed(this.currentChosen, this.currentPage, this.pageSize)
      .subscribe({
        next: (res) => {
          if (res.success && res.data) {
            const page = res.data;
            this.feedItems = [...this.feedItems, ...page.content];
            this.isLastPage = page.last;
          }
          this.loading = false;
        },
        error: () => { this.loading = false; }
      });
  }

  /** Called when a new post is created — refresh the feed */
  onPostCreated(): void {
    this.hasNewPosts = false;
    this.feedItems = [];
    this.currentPage = 0;
    this.isLastPage = false;
    this.loadFeed();
  }

  onChosenChange(chosen: string): void {
    this.currentChosen = chosen;
    this.feedItems = [];
    this.currentPage = 0;
    this.isLastPage = false;
    this.hasNewPosts = false;
    this.loadFeed();
  }

  loadMore(): void {
    this.currentPage++;
    this.loadFeed();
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
  // ==================== Scripture Functions ====================

  loadBooks(): void {
    this.sc.books = []; this.sc.chapters = []; this.sc.verses = [];
    this.sc.bookId = 0; this.sc.chapter = 0; this.sc.verseId = 0;
    if (!this.sc.testamentId) return;
    this.postSvc.getBooks(this.sc.testamentId).subscribe({
      next: res => { if (res.success) this.sc.books = res.data; }
    });
  }

  loadChapters(): void {
    this.sc.chapters = []; this.sc.verses = [];
    this.sc.chapter = 0; this.sc.verseId = 0;
    if (!this.sc.bookId) return;
    this.postSvc.getChapters(this.sc.bookId).subscribe({
      next: res => { if (res.success) this.sc.chapters = res.data; }
    });
  }

  loadVerses(): void {
    this.sc.verses = []; this.sc.verseId = 0;
    if (!this.sc.bookId || !this.sc.chapter) return;
    this.postSvc.getVerses(this.sc.bookId, this.sc.chapter).subscribe({
      next: res => { if (res.success) this.sc.verses = res.data; }
    });
  }

  onShared(postIdentifier: { postId: number; postType: string; count: number }): void {
    const item = this.feedItems.find(
      i => i.id === postIdentifier.postId && i.postType === postIdentifier.postType
    );
    if (item) {
      item.stats.shares = postIdentifier.count;
    }
  }
}
