import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <footer class="footer">
      <div class="container footer-content">
        <div class="footer-grid">
          <!-- Brand Info -->
          <div class="footer-brand">
            <div class="logo">
              <div class="logo-icon"><i class="ri-pulse-line"></i></div>
              <span class="logo-text">Tech<span class="gradient-text">Pulse</span></span>
            </div>
            <p class="brand-desc">
              Your premiere tech publication delivering deep technical insights into .NET 10, EF Core, MS SQL Server, Angular architecture, and high-performance Web APIs.
            </p>
            <div class="social-links">
              <a href="https://github.com" target="_blank" rel="noopener noreferrer" aria-label="GitHub"><i class="ri-github-fill"></i></a>
              <a href="https://x.com" target="_blank" rel="noopener noreferrer" aria-label="X"><i class="ri-twitter-x-fill"></i></a>
              <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><i class="ri-linkedin-fill"></i></a>
              <a [href]="rssUrl" target="_blank" rel="noopener noreferrer" title="RSS Feed" aria-label="RSS Feed"><i class="ri-rss-fill"></i></a>
            </div>
          </div>

          <!-- Quick Links -->
          <div class="footer-column">
            <h4>Explore</h4>
            <ul>
              <li><a routerLink="/">Featured Articles</a></li>
              <li><a routerLink="/search">Search & Filter</a></li>
              <li><a routerLink="/category/web-development">Web Development</a></li>
              <li><a routerLink="/category/dotnet-csharp">.NET & C#</a></li>
              <li><a routerLink="/category/architecture-ai">Architecture & AI</a></li>
            </ul>
          </div>

          <!-- Resources -->
          <div class="footer-column">
            <h4>System & Admin</h4>
            <ul>
              <li><a routerLink="/contact">Contact Support</a></li>
              <li><a routerLink="/login">CMS Portal</a></li>
              @if (!isProduction) {
                <li><a [href]="swaggerUrl" target="_blank" rel="noopener noreferrer">OpenAPI / Swagger</a></li>
              }
              <li><a [href]="sitemapUrl" target="_blank" rel="noopener noreferrer">SEO XML Sitemap</a></li>
              <li><a [href]="rssUrl" target="_blank" rel="noopener noreferrer">RSS Feed</a></li>
            </ul>
          </div>

          <!-- Tech Stack -->
          <div class="footer-column">
            <h4>Powered By</h4>
            <div class="tech-tags">
              <span class="tech-badge">.NET 10 API</span>
              <span class="tech-badge">EF Core</span>
              <span class="tech-badge">MS SQL</span>
              <span class="tech-badge">Angular SSR</span>
              <span class="tech-badge">Quill 2.0.3</span>
            </div>
          </div>
        </div>

        <div class="footer-bottom">
          <p>&copy; {{ currentYear }} TechPulse Blog. Built for speed, responsiveness & SEO excellence.</p>
        </div>
      </div>
    </footer>
  `,
  styles: [`
    .footer {
      background: var(--bg-secondary);
      border-top: 1px solid var(--border-color);
      padding: 4rem 0 2rem;
      margin-top: 5rem;
    }
    .footer-grid {
      display: grid;
      grid-template-columns: 2fr 1fr 1fr 1.5fr;
      gap: 3rem;
      margin-bottom: 3rem;
    }
    .logo {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      font-family: 'Outfit', sans-serif;
      font-weight: 800;
      font-size: 1.4rem;
      margin-bottom: 1rem;
    }
    .logo-icon {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      background: var(--accent-gradient);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
    }
    .brand-desc {
      color: var(--text-secondary);
      font-size: 0.9rem;
      line-height: 1.6;
      margin-bottom: 1.5rem;
    }
    .social-links {
      display: flex;
      gap: 1rem;
    }
    .social-links a {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: var(--bg-input);
      border: 1px solid var(--border-color);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--text-secondary);
      font-size: 1.1rem;
      transition: all 0.2s;
    }
    .social-links a:hover {
      background: var(--accent-primary);
      color: white;
      border-color: var(--accent-primary);
    }
    .footer-column h4 {
      font-size: 1.05rem;
      margin-bottom: 1.25rem;
      color: var(--text-primary);
    }
    .footer-column ul {
      list-style: none;
    }
    .footer-column li {
      margin-bottom: 0.75rem;
    }
    .footer-column a {
      color: var(--text-secondary);
      font-size: 0.9rem;
      transition: color 0.2s;
    }
    .footer-column a:hover {
      color: var(--accent-primary);
    }
    .tech-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }
    .tech-badge {
      padding: 0.3rem 0.7rem;
      border-radius: var(--radius-sm);
      background: var(--bg-input);
      border: 1px solid var(--border-color);
      font-size: 0.78rem;
      color: var(--text-secondary);
    }
    .footer-bottom {
      border-top: 1px solid var(--border-color);
      padding-top: 1.5rem;
      text-align: center;
      color: var(--text-muted);
      font-size: 0.85rem;
    }
    @media (max-width: 900px) {
      .footer-grid { grid-template-columns: 1fr 1fr; }
    }
    @media (max-width: 600px) {
      .footer-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class FooterComponent {
  readonly isProduction = environment.production;
  readonly currentYear = new Date().getFullYear();
  readonly swaggerUrl = `${environment.apiUrl}/swagger`;
  readonly sitemapUrl = `${environment.apiUrl}/api/sitemap/sitemap.xml`;
  readonly rssUrl = `${environment.apiUrl}/api/sitemap/rss.xml`;
}
