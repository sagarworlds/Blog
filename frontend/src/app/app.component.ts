import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { FooterComponent } from './shared/components/footer/footer.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterModule, NavbarComponent, FooterComponent],
  template: `
    @if (!isAdminRoute()) {
      <app-navbar></app-navbar>
      <main class="app-main-content">
        <router-outlet></router-outlet>
      </main>
      <app-footer></app-footer>
    } @else {
      <router-outlet></router-outlet>
    }
  `,
  styles: [`
    .app-main-content {
      min-height: calc(100vh - 72px - 350px);
    }
  `]
})
export class AppComponent {
  private router = inject(Router);

  isAdminRoute(): boolean {
    return this.router.url.startsWith('/admin');
  }
}
