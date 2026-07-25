import { Injectable, inject } from '@angular/core';
import { Title, Meta } from '@angular/platform-browser';

@Injectable({
  providedIn: 'root'
})
export class SeoService {
  private titleService = inject(Title);
  private metaService = inject(Meta);

  private readonly defaultTitle = 'TechPulse | Modern Developer & Architecture Blog';
  private readonly defaultDesc = 'Explore top articles on .NET 10, Angular, Entity Framework Core, MS SQL Server, Clean Architecture, and Web Development.';
  private readonly defaultImage = 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80';

  setMetaTags(title?: string, description?: string, image?: string, url?: string): void {
    const pageTitle = title ? `${title} | TechPulse` : this.defaultTitle;
    const pageDesc = description || this.defaultDesc;
    const pageImg = image || this.defaultImage;

    this.titleService.setTitle(pageTitle);

    this.metaService.updateTag({ name: 'description', content: pageDesc });

    // Open Graph Meta Tags
    this.metaService.updateTag({ property: 'og:title', content: pageTitle });
    this.metaService.updateTag({ property: 'og:description', content: pageDesc });
    this.metaService.updateTag({ property: 'og:image', content: pageImg });
    this.metaService.updateTag({ property: 'og:type', content: 'article' });

    // Twitter Card Tags
    this.metaService.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.metaService.updateTag({ name: 'twitter:title', content: pageTitle });
    this.metaService.updateTag({ name: 'twitter:description', content: pageDesc });
    this.metaService.updateTag({ name: 'twitter:image', content: pageImg });

    if (url) {
      this.metaService.updateTag({ property: 'og:url', content: url });
    }
  }

  resetMeta(): void {
    this.setMetaTags();
  }
}
