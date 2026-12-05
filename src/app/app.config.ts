import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, Routes } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { jwtInterceptor } from '@shared/interceptors/jwt.interceptor';
import { authGuard, guestGuard } from '@shared/guards/auth.guard';
//import { VerifyEmailComponent } from './components/verify-email/verify-email.component';
//import { ReelsComponent } from './features/reels/reels.component';

const routes: Routes = [
  {
    path: '',
    redirectTo: 'feed',
    pathMatch: 'full'
  },
 /* {
    path: 'verify-email',
    component: VerifyEmailComponent,
    title: 'Verify Email - DevotionSocial',
  },  
  // Bible routes
  {
    path: 'bible',
    loadComponent: () => import('./bible/read-bible/read-bible.component').then(m => m.ReadBibleComponent)
  },
  {
    path: 'bible/chapters-with-commentary',
    loadComponent: () => import('./bible/chapters-with-commentary/chapters-with-commentary.component').then(m => m.ChaptersWithCommentaryComponent)
  },
  {
    path: 'bible/search',
    loadComponent: () => import('./bible/bible-search/bible-search.component').then(m => m.BibleSearchComponent)
  },
  {
    path: 'forgot-password',
    canActivate: [guestGuard],
    loadComponent: () => import('./auth/forgot-password/forgot-password.component')
      .then(m => m.ForgotPasswordComponent)
  }, */
   {
    path: 'donate',
    loadComponent: () => import('./donate/donate.component')
      .then(m => m.DonateComponent)
  },
  { path: 'donate/africa', loadComponent: () => import('./donate-naira/donate-naira.component').then(m => m.DonateNairaComponent) },
/*{ path: 'profile/edit', loadComponent: () => import('./profile/edit-profile/edit-profile.component').then(m => m.EditProfileComponent) },
{ path: 'profile/change-password', loadComponent: () => import('./profile/change-password/change-password.component').then(m => m.ChangePasswordComponent) },
*/
  {
    path: 'feed',
    loadComponent: () => import('./feed/feed-list/feed-list.component').then(m => m.FeedListComponent)
  },

  {
    path: 'contact',
    loadComponent: () => import('./components/contact/contact.component').then(m => m.ContactComponent)
  },
 /* {
    path: 'reels',
    loadComponent: () => import('./features/reels/reels.component').then(m => m.ReelsComponent)
  },
 {
    path: 'devotionals/:id',
    loadComponent: () => import('./feed/single-post-view/single-post-view.component').then(m => m.SinglePostViewComponent),
    data: { postType: 'devotional' }
  },
  {
    path: 'videos/:id',
    loadComponent: () => import('./feed/single-post-view/single-post-view.component').then(m => m.SinglePostViewComponent),
    data: { postType: 'video' }
  },
  {
    path: 'posts/:id',
    loadComponent: () => import('./feed/single-post-view/single-post-view.component').then(m => m.SinglePostViewComponent),
    data: { postType: 'general' }
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'signup',
    canActivate: [guestGuard],
    loadComponent: () => import('./auth/signup/signup.component').then(m => m.SignupComponent)
  }, */
  {
    path: '**',
    redirectTo: 'feed'
  }
];

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(withInterceptors([jwtInterceptor])),
    provideAnimationsAsync()
  ]
};
