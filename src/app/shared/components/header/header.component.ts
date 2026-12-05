import { Component, HostListener, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink,  Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '@shared/services/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink,  FormsModule],
  template: `
    <nav class="navbar navbar-expand-md navbar-dark fixed-top" style="background-color: #0f8628;">
      <div class="container-fluid">
        <a class="navbar-brand fw-bold" routerLink="/feed">
          <!--<i class="bi bi-book"></i> --> <img src="assets/images/favicon.ico" alt="DevotionSocial Logo" class="img-fluid" style="height: 2rem;"> ConsecrationWord
        </a>
        <button class="navbar-toggler" type="button"
                data-bs-toggle="collapse" data-bs-target="#navbarMain"
                aria-controls="navbarMain" aria-expanded="false" aria-label="Toggle navigation">
          <span class="navbar-toggler-icon"></span>
        </button>

         <div class="collapse navbar-collapse" id="navbarMain">
           <ul class="navbar-nav me-auto mb-2 mb-md-0">

             Feed Dropdown  
            <li class="nav-item dropdown">
              <a class="nav-link dropdown-toggle" href="javascript:void(0)" role="button"
                 (click)="toggleDropdown('feed')">
                <i class="bi bi-house"></i> Content
              </a>
              @if (openDropdown === 'feed') {
                <ul class="dropdown-menu show">
                  <!-- <li><a class="dropdown-item" routerLink="/feed" [queryParams]="{chosen:'all'}"
                        (click)="closeAll(); collapseMenu()"><i class="bi bi-grid"></i> All Posts</a></li>  
                  <li><a class="dropdown-item" routerLink="/feed" [queryParams]="{chosen:'devotionals'}"
                        (click)="closeAll(); collapseMenu()"><i class="bi bi-journal-text"></i>Catholic Mass Readings</a></li>
                   <li><a class="dropdown-item" routerLink="/feed" [queryParams]="{chosen:'videos'}"
                        (click)="closeAll(); collapseMenu() "><i class="bi bi-play-circle"></i> Videos</a></li>
                  <li><a class="dropdown-item" routerLink="/feed" [queryParams]="{chosen:'general'}"
                        (click)="closeAll(); collapseMenu()"><i class="bi bi-pencil-square"></i> General Posts</a></li> -->
                   <li><a class="dropdown-item" routerLink="/contact" 
                        (click)="closeAll(); collapseMenu()"><i class="bi bi-telephone"></i> Contact Us</a></li> 
                      </ul>
              }
            </li>  

            <!-- Bible Dropdown 
            <li class="nav-item dropdown">
              <a class="nav-link dropdown-toggle" href="javascript:void(0)" role="button"
                 (click)="toggleDropdown('bible')">
                <i class="bi bi-journal-bookmark"></i> Bible
              </a>
              @if (openDropdown === 'bible') {
                <ul class="dropdown-menu show">
                  <li><a class="dropdown-item" routerLink="/bible" (click)="closeAll(); collapseMenu()">
                    <i class="bi bi-book"></i> English Bible (KJV)</a></li>
                  <li><a class="dropdown-item" routerLink="/bible/chapters-with-commentary" (click)="closeAll(); collapseMenu()">
                    <i class="bi bi-chat-dots"></i> Chapters with Commentary</a></li>
                  <li><a class="dropdown-item" routerLink="/bible" [queryParams]="{mode:'commentary'}" (click)="closeAll(); collapseMenu()  ">
                    <i class="bi bi-pencil"></i> Write Commentary</a></li>
                </ul>
              }
            </li> -->

            <!-- Search Dropdown  
            <li class="nav-item dropdown">
              <a class="nav-link dropdown-toggle" href="javascript:void(0)" role="button"
                 (click)="toggleDropdown('search')">
                <i class="bi bi-search"></i> Search
              </a>
              @if (openDropdown === 'search') {
                <ul class="dropdown-menu show search-dropdown p-2" style="min-width: 480px;">
                  <li class="mb-2">
                    <div class="input-group input-group-sm">
                      <input type="text" class="form-control" [(ngModel)]="bibleSearchQuery"
                             placeholder="Search the English Bible (KJV)"
                             (keyup.enter)="doBibleSearch()">
                      <button class="btn btn-primary" (click)="doBibleSearch()">
                        <i class="bi bi-search"></i>
                      </button>
                    </div>
                  </li>
                   <li><hr class="dropdown-divider"></li>
                  <li class="mb-2">
                    <div class="input-group input-group-sm">
                      <input type="text" class="form-control" [(ngModel)]="postSearchQuery"
                             placeholder="Search Posts, Videos and Devotionals"
                             (keyup.enter)="doPostSearch()">
                      <button class="btn btn-success" (click)="doPostSearch()">
                        <i class="bi bi-search"></i>
                      </button>
                    </div>
                  </li>
                   
                </ul>
              }
            </li> -->
           
            
            <!-- Search Dropdown  
            
             <li class="nav-item"><a class="nav-link" routerLink="/reels" (click)="closeAll(); collapseMenu()">
                <i class="bi bi-camera-reels"></i> Reels
              </a></li>   -->
          </ul>  

          <!-- Right side: Auth buttons or Profile -->
          <div class="d-flex align-items-center gap-2">
             <div class="nav-item dropdown" style="position: relative;">
              <a class="btn btn-danger btn-sm dropdown-toggle" href="javascript:void(0)"
                (click)="toggleDropdown('donate')">
                <i class="bi bi-heart-fill"></i> Donate
              </a>
              @if (openDropdown === 'donate') {
                <ul class="dropdown-menu donate-dropdown show" style="min-width: 220px;">
                  <li><a class="dropdown-item" routerLink="/donate/africa" (click)="closeAll(); collapseMenu()">
                    <i class="bi bi-currency-exchange"></i> Donate in African Currencies</a></li>
                  <li><a class="dropdown-item" routerLink="/donate" (click)="closeAll(); collapseMenu()">
                    <i class="bi bi-paypal"></i> Donate in Foreign Currencies</a></li>
                </ul>
              }
            </div> 
             
            <!--@if (auth.isLoggedIn()) {
                Profile Dropdown  
              <div class="nav-item dropdown" style="position: relative;">
                <a class="nav-link d-flex align-items-center gap-1 p-0" href="javascript:void(0)"
                   (click)="toggleDropdown('profile')" style="cursor:pointer;">
                  <span class="text-white-50 small d-none d-md-inline">Profile</span>
                  <img [src]="getAvatarUrl(auth.currentUser()?.profileImage)"
                       class="rounded-circle border border-2 border-light"
                       style="width:32px;height:32px;object-fit:cover;"
                       (error)="onImgError($event)">
                </a>
                @if (openDropdown === 'profile') {
                  <ul class="dropdown-menu dropdown-menu-end show">
                    <li class="dropdown-item-text fw-semibold text-primary">
                      {{ auth.currentUser()?.fullName }}
                    </li>
                    <li><hr class="dropdown-divider"></li>
                    <li><a class="dropdown-item" routerLink="/profile/edit" (click)="closeAll(); collapseMenu()">
                      <i class="bi bi-person"></i> Edit Profile</a></li>
                    <li><a class="dropdown-item" routerLink="/profile/change-password"  (click)="closeAll(); collapseMenu()">
                      <i class="bi bi-key"></i> Change Password</a></li>
                     <li><a class="dropdown-item" href="javascript:void(0)" (click)="closeAll()">
                      <i class="bi bi-file-post"></i> My Posts</a></li> 
                    <li><hr class="dropdown-divider"></li>
                    <li><a class="dropdown-item text-danger" href="javascript:void(0)"
                           (click)="logout()">
                      <i class="bi bi-box-arrow-right"></i> Logout</a></li>
                  </ul>
                }
              </div>
            } @else {
              <a class="btn btn-outline-light btn-sm" routerLink="/login" (click)="collapseMenu()">
                <i class="bi bi-box-arrow-in-right"></i> Login
              </a>
              <a class="btn btn-light btn-sm" routerLink="/signup" (click)="collapseMenu()">
                <i class="bi bi-person-plus"></i> Sign Up
              </a>
} -->
          </div>
        </div>
      </div>
    </nav>
  `,
 styles: [`
    .dropdown-menu.show {
      display: block;
    }
    /* Donate dropdown pinned to screen right edge */
.donate-dropdown.show {
  position: fixed;
  right: 0;
  left: auto !important;
}
    .search-dropdown {
      right: auto;
      left: 0;
    }
    /* Profile dropdown pinned to right edge */
    .dropdown-menu-end.show {
  right: 0 !important;
  left: auto !important;
  position: absolute;
}
@media (max-width: 767px) {
  .dropdown-menu-end.show {
    right: auto !important;
    left: 0 !important;
    min-width: 200px;
  }
}
    /* Search fields larger */
    .search-dropdown .input-group {
      min-width: 480px;
    }
    .search-dropdown .form-control {
      height: calc(1.35 * 2.1rem);
      font-size: 0.95rem;
    }
    .search-dropdown .btn {
      height: calc(1.35 * 2.1rem);
    }
    @media (max-width: 767px) {
      .search-dropdown { min-width: 100% !important; }
      .search-dropdown .input-group { min-width: 100%; }
      .dropdown-menu-end { right: 0; left: auto; }
    }
  `]
})
export class HeaderComponent {
  openDropdown: string | null = null;

  bibleSearchQuery = '';
  postSearchQuery = '';
  profileSearchQuery = '';

  constructor(
    public auth: AuthService,
    private router: Router,
    private elRef: ElementRef
  ) {}

  toggleDropdown(name: string): void {
    this.openDropdown = this.openDropdown === name ? null : name;
  }

  closeAll(): void {
    this.openDropdown = null;
  }
  collapseMenu(): void {
  const navbar = document.getElementById('navbarMain');
  if (navbar?.classList.contains('show')) {
    navbar.classList.remove('show');
  }
}
  @HostListener('document:click', ['$event'])
  onDocClick(event: MouseEvent): void {
    if (!this.elRef.nativeElement.contains(event.target)) {
      this.openDropdown = null;
    }
  }

  // Search actions
  doBibleSearch(): void {
    if (!this.bibleSearchQuery.trim()) return;
    this.closeAll();
     this.collapseMenu();
    this.router.navigate(['/bible/search'], {
      queryParams: { q: this.bibleSearchQuery.trim() }
    });
    this.bibleSearchQuery = '';
  }

  doPostSearch(): void {
    if (!this.postSearchQuery.trim()) return;
    this.closeAll();
    // Future: navigate to post search results
    // this.router.navigate(['/search'], { queryParams: { q: this.postSearchQuery.trim() } });
    this.postSearchQuery = '';
  }

  doProfileSearch(): void {
    if (!this.profileSearchQuery.trim()) return;
    this.closeAll();
    // Future: navigate to profile search results
    // this.router.navigate(['/profiles'], { queryParams: { q: this.profileSearchQuery.trim() } });
    this.profileSearchQuery = '';
  }

  logout(): void {
    this.closeAll();
     this.collapseMenu();
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  getAvatarUrl(image: string | null | undefined): string {
    if (!image || image === 'dummy.jpg' || image === 'null') {
      return '/api/uploads/profiles/dummy.jpg';
    }
    if (image.startsWith('/') || image.startsWith('http') || image.startsWith('data:')) return image;
    return '/api/uploads/profiles/' + image;
  }

  onImgError(event: Event): void {
    (event.target as HTMLImageElement).src = '/api/uploads/profiles/dummy.jpg';
  }
}
