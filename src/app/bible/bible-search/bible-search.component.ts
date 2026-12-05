import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { BibleService } from '@shared/services/bible.service';

@Component({
  selector: 'app-bible-search',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="search-wrapper my-3">
      <h4 class="text-center text-primary mb-3">
        <i class="bi bi-search"></i> Search the English Bible (KJV)
      </h4>

      <div class="input-group mb-3 mx-auto" style="max-width: 600px;">
        <input type="text" class="form-control" [(ngModel)]="query"
               placeholder="Enter search text..." (keyup.enter)="search()">
        <button class="btn btn-primary" (click)="search()" [disabled]="loading || !query.trim()">
          <i class="bi bi-search"></i> Search
        </button>
      </div>

      @if (totalMatches > 0) {
        <div class="text-center mb-3">
          <span class="badge bg-success fs-6">
            "{{ searchedQuery }}" found in {{ totalMatches }} verse(s)
          </span>
        </div>
      }

      @if (searched && totalMatches === 0 && !loading) {
        <div class="alert alert-warning text-center">
          No results found for "{{ searchedQuery }}"
        </div>
      }

      @if (results.length > 0) {
        <table class="table table-striped">
          <tbody>
            @for (r of results; track r.id; let i = $index) {
              <tr>
                <td class="text-center" style="width: 40px;">{{ i + 1 }}</td>
                <td [innerHTML]="highlightText(r.text, searchedQuery)"
                    style="font-family: Georgia, serif;"></td>
                <td style="width: 100px;">
                  <button class="btn btn-outline-success btn-sm"
                          (click)="goToChapter(r)">
                    {{ getBookAbbreviation(r.bookId) }} {{ r.chapter }}:{{ r.verse }}
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table>

        @if (!isLast) {
          <div class="text-center mb-3">
            <button class="btn btn-outline-primary" (click)="loadMore()" [disabled]="loading">
              @if (loading) {
                <span class="spinner-border spinner-border-sm me-1"></span>
              }
              Load More ({{ results.length }} of {{ totalMatches }})
            </button>
          </div>
        }
      }

      @if (loading && results.length === 0) {
        <div class="text-center py-5">
          <div class="spinner-border text-primary"></div>
        </div>
      }
    </div>
  `,
  styles: [`
    .search-wrapper { max-width: 900px; margin: 0 auto; padding: 0 1rem; }
  `]
})
export class BibleSearchComponent implements OnInit {
  query = '';
  searchedQuery = '';
  results: any[] = [];
  totalMatches = 0;
  currentPage = 0;
  isLast = false;
  loading = false;
  searched = false;

  private bookMap: Map<number, string> = new Map();

  constructor(
    private bibleService: BibleService,
    private router: Router,
    private route: ActivatedRoute,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    this.bibleService.getBooks().subscribe(res => {
      if (res.success) {
        res.data.forEach((b: any) => this.bookMap.set(b.id, b.abbreviation));
      }
    });
    this.route.queryParams.subscribe(params => {
      if (params['q']) {
        this.query = params['q'];
        this.search();
      }
    });
  }

  search(): void {
    if (!this.query.trim()) return;
    this.searchedQuery = this.query.trim();
    this.results = [];
    this.currentPage = 0;
    this.searched = true;
    this.doSearch();
  }

  loadMore(): void {
    this.currentPage++;
    this.doSearch();
  }

  private doSearch(): void {
    this.loading = true;
    this.bibleService.searchBible(this.searchedQuery, this.currentPage, 100).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success) {
          this.results = [...this.results, ...res.data.results];
          this.totalMatches = res.data.totalMatches;
          this.isLast = res.data.last;
        }
      },
      error: () => { this.loading = false; }
    });
  }

  /** Highlight matched text in green — returns SafeHtml to preserve inline styles */
  highlightText(text: string, query: string): SafeHtml {
    if (!query) return this.sanitizer.bypassSecurityTrustHtml(text);
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    const highlighted = text.replace(regex, '<b style="color:green;">$1</b>');
    return this.sanitizer.bypassSecurityTrustHtml(highlighted);
  }

  getBookAbbreviation(bookId: number): string {
    return this.bookMap.get(bookId) || '??';
  }

  goToChapter(verse: any): void {
    this.router.navigate(['/bible'], {
      queryParams: { bookId: verse.bookId, chapter: verse.chapter }
    });
  }
}
