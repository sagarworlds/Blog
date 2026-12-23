import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { PostDetailComponent } from './pages/post-detail/post-detail.component';
import { SearchComponent } from './pages/search/search.component';
import { ContactComponent } from './pages/contact/contact.component';
import { LoginComponent } from './pages/login/login.component';
import { ForgotPasswordComponent } from './pages/forgot-password/forgot-password.component';
import { ResetPasswordComponent } from './pages/reset-password/reset-password.component';

import { AdminLayoutComponent } from './admin/admin-layout/admin-layout.component';
import { DashboardComponent } from './admin/dashboard/dashboard.component';
import { PostListComponent } from './admin/post-list/post-list.component';
import { PostEditorComponent } from './admin/post-editor/post-editor.component';
import { CategoryManagerComponent } from './admin/category-manager/category-manager.component';
import { MessagesComponent } from './admin/messages/messages.component';
import { CommentModerationComponent } from './admin/comment-moderation/comment-moderation.component';
import { NewsletterAdminComponent } from './admin/newsletter-admin/newsletter-admin.component';
import { ProfileComponent } from './admin/profile/profile.component';
import { UsersComponent } from './admin/users/users.component';

import { authGuard, adminGuard, editorOrAdminGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  // Public Routes
  { path: '', component: HomeComponent },
  { path: 'category/:slug', component: HomeComponent },
  { path: 'post/:slug', component: PostDetailComponent },
  { path: 'search', component: SearchComponent },
  { path: 'contact', component: ContactComponent },
  { path: 'login', component: LoginComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'reset-password', component: ResetPasswordComponent },

  // Protected Editorial / Admin Studio Routes
  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DashboardComponent, canActivate: [editorOrAdminGuard] },
      { path: 'posts', component: PostListComponent },
      { path: 'posts/new', component: PostEditorComponent },
      { path: 'posts/edit/:id', component: PostEditorComponent },
      { path: 'categories', component: CategoryManagerComponent, canActivate: [editorOrAdminGuard] },
      { path: 'comments', component: CommentModerationComponent, canActivate: [editorOrAdminGuard] },
      { path: 'messages', component: MessagesComponent, canActivate: [editorOrAdminGuard] },
      { path: 'newsletter', component: NewsletterAdminComponent, canActivate: [adminGuard] },
      { path: 'users', component: UsersComponent, canActivate: [adminGuard] },
      { path: 'profile', component: ProfileComponent }
    ]
  },

  { path: '**', redirectTo: '' }
];
