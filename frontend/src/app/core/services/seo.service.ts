import { Injectable, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Title, Meta } from '@angular/platform-browser';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class SeoService {
  private titleService = inject(Title);
  private metaService = inject(Meta);
  private document = inject(DOCUMENT);

  private readonly siteName = 'TechPulse';
  private readonly defaultTitle = 'TechPulse | Modern Developer & Architecture Blog';
  private readonly defaultDesc = 'Explore top articles on .NET 10, Angular, Entity Framework Core, MS SQL Server, Clean Architecture, and Web Development.';
  private readonly defaultImage = 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80';
  private readonly jsonLdElementId = 'seo-json-ld';

  setMetaTags(
    title?: string,
    description?: string,
    image?: string,
    url?: string,
    type: 'website' | 'article' = 'website'
  ): void {
    const cleanTitle = title?.trim();
    const pageTitle = !cleanTitle
      ? this.defaultTitle
      : cleanTitle.includes(this.siteName)
        ? cleanTitle
        : `${cleanTitle} | ${this.siteName}`;
    const pageDesc = description?.trim() || this.defaultDesc;
    const rawImage = image?.trim() || this.defaultImage;
    const pageImg = this.resolveAbsoluteUrl(rawImage);
    const canonicalUrl = url ? this.resolveAbsoluteUrl(url) : this.getCurrentCanonicalUrl();

    this.titleService.setTitle(pageTitle);

    this.metaService.updateTag({ name: 'description', content: pageDesc });
    this.metaService.updateTag({ property: 'og:site_name', content: this.siteName });
    this.metaService.updateTag({ property: 'og:title', content: pageTitle });
    this.metaService.updateTag({ property: 'og:description', content: pageDesc });
    this.metaService.updateTag({ property: 'og:image', content: pageImg });
    this.metaService.updateTag({ property: 'og:type', content: type });
    this.metaService.updateTag({ property: 'og:url', content: canonicalUrl });

    this.metaService.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.metaService.updateTag({ name: 'twitter:title', content: pageTitle });
    this.metaService.updateTag({ name: 'twitter:description', content: pageDesc });
    this.metaService.updateTag({ name: 'twitter:image', content: pageImg });

    this.setCanonicalLink(canonicalUrl);
  }

  setJsonLd(schema: Record<string, unknown>): void {
    this.removeJsonLd();
    const script = this.document.createElement('script');
    script.id = this.jsonLdElementId;
    script.type = 'application/ld+json';
    script.text = JSON.stringify(schema);
    this.document.head.appendChild(script);
  }

  removeJsonLd(): void {
    const existing = this.document.getElementById(this.jsonLdElementId);
    if (existing) {
      existing.remove();
    }
  }

  resolveMediaUrl(path?: string | null): string {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }
    return `${environment.apiUrl}${path.startsWith('/') ? '' : '/'}${path}`;
  }

  resetMeta(): void {
    this.removeJsonLd();
    this.setMetaTags();
  }

  private setCanonicalLink(href: string): void {
    let link = this.document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', href);
  }

  private resolveAbsoluteUrl(value: string): string {
    if (value.startsWith('http://') || value.startsWith('https://')) {
      return value;
    }
    const base = environment.siteUrl.replace(/\/$/, '');
    return `${base}${value.startsWith('/') ? '' : '/'}${value}`;
  }

  private getCurrentCanonicalUrl(): string {
    const path = this.document.location?.pathname || '/';
    return this.resolveAbsoluteUrl(path);
  }
}
