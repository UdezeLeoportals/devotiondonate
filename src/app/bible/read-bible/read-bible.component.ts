import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { BibleService } from '@shared/services/bible.service';
import { AuthService } from '@shared/services/auth.service';
import { TimeAgoPipe } from '@shared/pipes/time-ago.pipe';

@Component({
  selector: 'app-read-bible',
  standalone: true,
  imports: [CommonModule, FormsModule, TimeAgoPipe],
  template: `
    <div class="bible-wrapper my-3">

      <!-- Book Selector: button that always opens modal on click -->
      <div class="text-center mb-3">
        <h4 class="text-primary mb-2"><i class="bi bi-book"></i> English Bible </h4>
        <button class="btn btn-outline-primary book-select-btn mx-auto d-flex align-items-center justify-content-between"
                (click)="openBookSelector()">
          <span>{{ currentBook ? currentBook.bookName + ' (' + currentBook.abbreviation + ')' : 'Select a Book' }}</span>
          <i class="bi bi-chevron-down ms-2"></i>
        </button>
      </div>

      <!-- Current chapter display -->
      @if (verses.length > 0 && currentBook) {
        <div class="chapter-display">
          <h2 class="text-center text-primary mb-1">{{ currentBook.book }}</h2>
          <h3 class="text-center text-secondary mb-3">Chapter {{ currentChapter }}</h3>

          <table class="table table-striped">
            <tbody>
              @for (v of verses; track v.id) {
                <tr>
                  <td class="verse-num"><b class="text-success">{{ v.verse }}</b></td>
                  <td class="verse-text" [innerHTML]="trustHtml(v.text)"></td>
                </tr>
              }
            </tbody>
          </table>

          <!-- Navigation + Stats -->
          <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
            <button class="btn btn-outline-success btn-sm" (click)="prevChapter()"
                    [disabled]="!hasPreviousChapter()">
              <i class="bi bi-chevron-left"></i> Previous
            </button>
            <span class="text-muted small">
              {{ verses.length }} verses
              <!-- @if (commentaryCount > 0) {
                · {{ commentaryCount }} commentaries
            } -->
            </span>
            <div class="d-flex gap-2">
               <button class="btn btn-outline-primary btn-sm" (click)="toggleCommentary()">
                <i class="bi bi-chat-dots"></i>
                {{ showCommentary ? 'Hide Commentary' : 'View or Write Commentary' }}
              </button>  
              <button class="btn btn-outline-success btn-sm" (click)="nextChapter()"
                      [disabled]="!hasNextChapter()">
                Next <i class="bi bi-chevron-right"></i>
              </button>
            </div>
          </div>

          <!-- Commentary Section -->
          @if (showCommentary) {
            <div class="commentary-section border-top pt-3">
              <h5 class="mb-3"><i class="bi bi-chat-dots"></i> Commentary</h5>

              @if (hasNewCommentaryFlag) {
                <div class="alert alert-info py-2 d-flex justify-content-between align-items-center">
                  <span>New commentaries available</span>
                  <button class="btn btn-sm btn-info" (click)="loadCommentaries()">
                    <i class="bi bi-arrow-clockwise"></i> Reload
                  </button>
                </div>
              }

              <!-- Add Commentary Form -->
              @if (auth.isLoggedIn()) {
                <div class="d-flex gap-2 mb-3 align-items-start">
                  <img [src]="getAvatarUrl(auth.currentUser()?.profileImage)"
                       class="rounded-circle" style="width:36px;height:36px;object-fit:cover;">
                  <div class="flex-grow-1">
                    <textarea class="form-control form-control-sm" rows="2"
                              [(ngModel)]="newCommentary"
                              placeholder="Write your commentary..."></textarea>
                    <button class="btn btn-primary btn-sm mt-1" (click)="submitCommentary()"
                            [disabled]="!newCommentary.trim() || submitting">
                      {{ submitting ? 'Posting...' : 'Post' }}
                    </button>
                  </div>
                </div>
              } @else {
                <div class="alert alert-warning py-2 mb-3">
                  <i class="bi bi-lock"></i> <a href="/login" class="alert-link">Log in</a> to write commentary.
                </div>
              }

              <!-- Commentary List -->
              @for (c of commentaries; track c.id) {
                <div class="d-flex gap-2 mb-3">
                  <img [src]="getAvatarUrl(c.userAvatar)"
                       class="rounded-circle" style="width:32px;height:32px;object-fit:cover;">
                  <div>
                    <div class="fw-semibold small">{{ c.userName }}
                      <span class="text-muted fw-normal ms-1">{{ c.createdAt | timeAgo }}</span>
                    </div>
                    <div class="small" style="white-space: pre-wrap;">{{ c.commentary }}</div>
                  </div>
                </div>
              }

              @if (commentaries.length === 0 && !commentaryLoading) {
                <p class="text-muted small">No commentaries yet. Be the first!</p>
              }

              @if (commentaryLoading) {
                <div class="text-center py-2">
                  <div class="spinner-border spinner-border-sm text-primary"></div>
                </div>
              }

              @if (!commentaryLast && commentaries.length > 0) {
                <div class="text-center">
                  <button class="btn btn-outline-secondary btn-sm" (click)="loadMoreCommentaries()">
                    Load More
                  </button>
                </div>
              }
            </div>
          }
        </div>
      }

      @if (loading) {
        <div class="text-center py-5">
          <div class="spinner-border text-primary"></div>
          <p class="text-muted mt-2">Loading...</p>
        </div>
      }
    </div>

    <!-- Book Selector Modal -->
    @if (showBookModal) {
      <div class="modal-backdrop-custom" (click)="showBookModal = false">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h5 class="mb-0">Select a Book</h5>
            <button class="btn-close" (click)="showBookModal = false"></button>
          </div>
          <div class="book-list">
            @for (book of books; track book.id) {
              <button class="book-item" (click)="onBookSelected(book)"
                      [class.active]="book.id === currentBook?.id">
                <span>{{ book.bookName }}</span>
                <span class="text-muted small">({{ book.numberOfChapters }} ch)</span>
              </button>
            }
          </div>
        </div>
      </div>
    }

    <!-- Chapter Grid Modal -->
    @if (showChapterModal) {
      <div class="modal-backdrop-custom" (click)="showChapterModal = false">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h5 class="mb-0">Chapters of {{ modalBook?.bookName }}</h5>
            <button class="btn-close" (click)="showChapterModal = false"></button>
          </div>
          <div class="chapter-grid">
            @for (n of chapterNumbers; track n) {
              <button class="chapter-btn" (click)="selectChapter(n)"
                      [class.active]="n === currentChapter && modalBook?.id === currentBook?.id">
                {{ n }}
              </button>
            }
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .bible-wrapper { max-width: 800px; margin: 0 auto; padding: 0 1rem; }
    .book-select-btn {
      max-width: 400px; width: 100%; padding: 8px 16px;
      border-radius: 8px; font-size: 1rem; text-align: left;
    }
    .verse-num { width: 40px; text-align: center; vertical-align: top; }
    .verse-text { font-family: 'Georgia', serif; font-size: 1rem; line-height: 1.7; }

    /* Modals */
    .modal-backdrop-custom {
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0,0,0,0.5); z-index: 1050;
      display: flex; align-items: center; justify-content: center;
    }
    .modal-card {
      background: white; border-radius: 12px; padding: 24px;
      max-width: 500px; width: 90%; max-height: 80vh; overflow-y: auto;
      box-shadow: 0 8px 30px rgba(0,0,0,0.2);
    }

    /* Book list in modal */
    .book-list { display: flex; flex-direction: column; gap: 2px; }
    .book-item {
      display: flex; justify-content: space-between; align-items: center;
      padding: 8px 12px; border: none; background: #f8f9fa; border-radius: 6px;
      cursor: pointer; transition: background 0.15s; text-align: left;
    }
    .book-item:hover { background: #e3f2fd; }
    .book-item.active { background: #1565c0; color: white; }
    .book-item.active .text-muted { color: rgba(255,255,255,0.7) !important; }

    /* Chapter grid */
    .chapter-grid {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(48px, 1fr));
      gap: 8px;
    }
    .chapter-btn {
      width: 48px; height: 48px; border: 1px solid #dee2e6; border-radius: 8px;
      background: #f8f9fa; font-weight: 600; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      transition: all 0.15s;
    }
    .chapter-btn:hover { background: #1565c0; color: white; border-color: #1565c0; }
    .chapter-btn.active { background: #1565c0; color: white; border-color: #1565c0; }

    .commentary-section { max-width: 100%; }

    @media (max-width: 576px) {
      .bible-wrapper { padding: 0 0.5rem; }
      .verse-text { font-size: 0.92rem; }
    }
  `]
})
export class ReadBibleComponent implements OnInit, OnDestroy {
  books: any[] = [];
  currentBook: any = null;
  currentChapter = 1;
  verses: any[] = [];
  loading = false;

  // Book selector modal
  showBookModal = false;

  // Chapter modal
  showChapterModal = false;
  modalBook: any = null;
  chapterNumbers: number[] = [];

  // Commentary
  showCommentary = false;
  commentaries: any[] = [];
  commentaryCount = 0;
  commentaryLoading = false;
  commentaryPage = 0;
  commentaryLast = false;
  currentChapterId: number | null = null;
  newCommentary = '';
  submitting = false;
  hasNewCommentaryFlag = false;
  private checkInterval: any = null;
  private lastCheckTime: string = '';

  constructor(
    private bibleService: BibleService,
    public auth: AuthService,
    private route: ActivatedRoute,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    this.bibleService.getBooks().subscribe(res => {
      if (res.success) {
        this.books = res.data;
        this.route.queryParams.subscribe(params => {
          const bookId = params['bookId'] ? +params['bookId'] : null;
          const chapter = params['chapter'] ? +params['chapter'] : null;

          if (bookId && chapter) {
            const book = this.books.find(b => b.id === bookId);
            if (book) {
              this.currentBook = book;
              this.loadChapter(bookId, chapter);
              return;
            }
          }

          if (this.books.length > 0) {
            this.currentBook = this.books[0];
            this.loadChapter(this.books[0].id, 1);
          }
        });
      }
    });
  }

  ngOnDestroy(): void {
    this.stopCommentaryCheck();
  }

  // ==================== FIX #1: Button-based book selector ====================

  openBookSelector(): void {
    this.showBookModal = true;
  }

  onBookSelected(book: any): void {
    this.showBookModal = false;
    this.modalBook = book;
    this.chapterNumbers = Array.from({ length: book.numberOfChapters }, (_, i) => i + 1);
    this.showChapterModal = true;
  }

  selectChapter(chapterNumber: number): void {
    this.showChapterModal = false;
    this.currentBook = this.modalBook;
    this.loadChapter(this.currentBook.id, chapterNumber);
  }

  // ==================== FIX #2: Trust HTML for red-letter verses ====================

  trustHtml(html: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  // ==================== Chapter loading ====================

  loadChapter(bookId: number, chapter: number): void {
    this.loading = true;
    this.currentChapter = chapter;
    this.showCommentary = false;
    this.commentaries = [];
    this.hasNewCommentaryFlag = false;
    this.stopCommentaryCheck();

    const book = this.books.find(b => b.id === bookId);
    if (book) this.currentBook = book;

    this.bibleService.getVerses(bookId, chapter).subscribe({
      next: (res) => {
        this.loading = false;
        this.verses = res.success ? res.data : [];
        this.bibleService.getChapters(bookId).subscribe(chRes => {
          if (chRes.success) {
            const ch = chRes.data.find((c: any) => c.chapterNumber === chapter);
            this.currentChapterId = ch?.id || null;
            if (this.currentChapterId) {
              this.bibleService.getCommentary(this.currentChapterId, 0, 1).subscribe(cRes => {
                this.commentaryCount = cRes.success ? cRes.data.total : 0;
              });
            }
          }
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      error: () => { this.loading = false; }
    });
  }

  // ==================== FIX #4: Cross-book navigation ====================

  hasNextChapter(): boolean {
    if (!this.currentBook) return false;
    if (this.currentChapter < this.currentBook.numberOfChapters) return true;
    const idx = this.books.findIndex(b => b.id === this.currentBook.id);
    return idx < this.books.length - 1;
  }

  hasPreviousChapter(): boolean {
    if (!this.currentBook) return false;
    if (this.currentChapter > 1) return true;
    const idx = this.books.findIndex(b => b.id === this.currentBook.id);
    return idx > 0;
  }

  nextChapter(): void {
    if (!this.currentBook) return;

    if (this.currentChapter < this.currentBook.numberOfChapters) {
      this.loadChapter(this.currentBook.id, this.currentChapter + 1);
    } else {
      // Cross to first chapter of next book in ordered array
      const idx = this.books.findIndex(b => b.id === this.currentBook.id);
      if (idx < this.books.length - 1) {
        const nextBook = this.books[idx + 1];
        this.currentBook = nextBook;
        this.loadChapter(nextBook.id, 1);
      }
    }
  }

  prevChapter(): void {
    if (!this.currentBook) return;

    if (this.currentChapter > 1) {
      this.loadChapter(this.currentBook.id, this.currentChapter - 1);
    } else {
      // Cross to last chapter of previous book in ordered array
      const idx = this.books.findIndex(b => b.id === this.currentBook.id);
      if (idx > 0) {
        const prevBook = this.books[idx - 1];
        this.currentBook = prevBook;
        this.loadChapter(prevBook.id, prevBook.numberOfChapters);
      }
    }
  }

  // ==================== Commentary ====================

  toggleCommentary(): void {
    this.showCommentary = !this.showCommentary;
    if (this.showCommentary && this.commentaries.length === 0) {
      this.loadCommentaries();
      this.startCommentaryCheck();
    } else if (!this.showCommentary) {
      this.stopCommentaryCheck();
    }
  }

  loadCommentaries(): void {
    if (!this.currentChapterId) return;
    this.commentaryLoading = true;
    this.commentaryPage = 0;
    this.hasNewCommentaryFlag = false;

    this.bibleService.getCommentary(this.currentChapterId, 0, 50).subscribe({
      next: (res) => {
        this.commentaryLoading = false;
        if (res.success) {
          this.commentaries = res.data.commentaries;
          this.commentaryCount = res.data.total;
          this.commentaryLast = res.data.last;
          this.lastCheckTime = new Date().toISOString().replace('Z', '');
        }
      },
      error: () => { this.commentaryLoading = false; }
    });
  }

  loadMoreCommentaries(): void {
    if (!this.currentChapterId || this.commentaryLast) return;
    this.commentaryPage++;
    this.commentaryLoading = true;

    this.bibleService.getCommentary(this.currentChapterId, this.commentaryPage, 50).subscribe({
      next: (res) => {
        this.commentaryLoading = false;
        if (res.success) {
          this.commentaries = [...this.commentaries, ...res.data.commentaries];
          this.commentaryLast = res.data.last;
        }
      },
      error: () => { this.commentaryLoading = false; }
    });
  }

  submitCommentary(): void {
    if (!this.currentChapterId || !this.newCommentary.trim()) return;
    this.submitting = true;

    this.bibleService.addCommentary(this.currentChapterId, this.newCommentary).subscribe({
      next: (res) => {
        this.submitting = false;
        if (res.success) {
          this.commentaries.unshift(res.data);
          this.commentaryCount++;
          this.newCommentary = '';
        }
      },
      error: () => { this.submitting = false; }
    });
  }

  private startCommentaryCheck(): void {
    this.stopCommentaryCheck();
    this.checkInterval = setInterval(() => {
      if (this.currentChapterId && this.lastCheckTime) {
        this.bibleService.checkNewCommentaries(this.currentChapterId, this.lastCheckTime)
          .subscribe(res => {
            if (res.success && res.data) {
              this.hasNewCommentaryFlag = true;
            }
          });
      }
    }, 60000);
  }

  private stopCommentaryCheck(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  // ==================== Helpers ====================

  getAvatarUrl(image: string | null | undefined): string {
    if (!image || image === 'dummy.jpg' || image === 'null') {
      return '/api/uploads/profiles/dummy.jpg';
    }
    if (image.startsWith('/') || image.startsWith('http')) return image;
    return '/api/uploads/profiles/' + image;
  }
}
