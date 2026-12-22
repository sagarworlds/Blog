import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ContactService } from '../../core/services/contact.service';
import { SeoService } from '../../core/services/seo.service';
import { ToastService } from '../../core/services/toast.service';
import { ContactForm } from '../../core/models/blog.models';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container contact-page">
      <header class="contact-header">
        <h1 class="page-title">Get in <span class="gradient-text">Touch</span></h1>
        <p class="page-subtitle">Have a technical inquiry, feedback, or publication submission? Send us a message.</p>
      </header>

      <div class="contact-grid">
        <!-- Contact Info Card -->
        <div class="info-card glass-card">
          <h2>Contact Information</h2>
          <p>We are always open to discussing architecture reviews, tech writing, or platform feedback.</p>

          <div class="info-item">
            <i class="ri-mail-line icon"></i>
            <div>
              <h4>Email Support</h4>
              <p>contact&#64;techpulse.dev</p>
            </div>
          </div>

          <div class="info-item">
            <i class="ri-map-pin-line icon"></i>
            <div>
              <h4>Location</h4>
              <p>Global Remote / Developer Community</p>
            </div>
          </div>

          @if (!isProduction) {
            <div class="info-item">
              <i class="ri-code-s-slash-line icon"></i>
              <div>
                <h4>API Documentation</h4>
                <p><a [href]="swaggerUrl" target="_blank" rel="noopener noreferrer" class="accent-link">OpenAPI Swagger UI</a></p>
              </div>
            </div>
          }
        </div>

        <!-- Contact Form -->
        <form (submit)="onSubmit($event)" class="contact-form glass-card">
          <h2>Send Message</h2>

          @if (submitted) {
            <div class="alert alert-success">
              <i class="ri-checkbox-circle-fill"></i> Thank you! Your message has been sent successfully. Our editorial team will review it shortly.
            </div>
          }
          @if (errorMessage) {
            <div class="alert alert-error">
              <i class="ri-error-warning-fill"></i> {{ errorMessage }}
            </div>
          }

          <div class="form-group">
            <label class="form-label">Full Name</label>
            <input type="text" [(ngModel)]="form.name" name="name" required minlength="2" placeholder="Alex Rivera" class="form-input" />
          </div>

          <div class="form-group">
            <label class="form-label">Email Address</label>
            <input type="email" [(ngModel)]="form.email" name="email" required placeholder="alex@company.com" class="form-input" />
          </div>

          <div class="form-group">
            <label class="form-label">Subject</label>
            <input type="text" [(ngModel)]="form.subject" name="subject" required minlength="3" placeholder="Tech Inquiry / Article Proposal" class="form-input" />
          </div>

          <div class="form-group">
            <label class="form-label">Message</label>
            <textarea [(ngModel)]="form.message" name="message" rows="5" required minlength="10" placeholder="Write your message details (min 10 characters)..." class="form-textarea"></textarea>
          </div>

          <button type="submit" [disabled]="submitting" class="btn btn-primary btn-lg">
            <i class="ri-send-plane-fill"></i> {{ submitting ? 'Sending Message...' : 'Send Message' }}
          </button>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .contact-page { padding: 3rem 0; }
    .contact-header { text-align: center; max-width: 650px; margin: 0 auto 3.5rem; }
    .page-title { font-size: 2.6rem; margin-bottom: 0.75rem; }
    .page-subtitle { color: var(--text-secondary); font-size: 1.1rem; }

    .contact-grid { display: grid; grid-template-columns: 1fr 1.6fr; gap: 2.5rem; }
    .info-card { padding: 2.5rem; display: flex; flex-direction: column; gap: 1.75rem; }
    .info-card h2 { font-size: 1.5rem; }
    .info-card p { color: var(--text-secondary); font-size: 0.95rem; line-height: 1.6; }
    .info-item { display: flex; align-items: flex-start; gap: 1rem; }
    .info-item .icon {
      font-size: 1.5rem;
      color: var(--accent-primary);
      background: rgba(99, 102, 241, 0.15);
      padding: 0.75rem;
      border-radius: 12px;
    }
    .info-item h4 { font-size: 1rem; margin-bottom: 0.2rem; }
    .info-item p { margin: 0; font-size: 0.9rem; }
    .accent-link { color: var(--accent-primary); font-weight: 600; }

    .contact-form { padding: 2.5rem; }
    .contact-form h2 { font-size: 1.5rem; margin-bottom: 1.5rem; }
    .btn-lg { width: 100%; padding: 0.95rem; font-size: 1rem; }

    .alert-success {
      background: rgba(16, 185, 129, 0.15);
      border: 1px solid rgba(16, 185, 129, 0.3);
      color: #34d399;
      padding: 1rem;
      border-radius: var(--radius-sm);
      margin-bottom: 1.5rem;
      font-size: 0.92rem;
    }
    .alert-error {
      background: rgba(239, 68, 68, 0.15);
      border: 1px solid rgba(239, 68, 68, 0.3);
      color: #f87171;
      padding: 1rem;
      border-radius: var(--radius-sm);
      margin-bottom: 1.5rem;
      font-size: 0.92rem;
    }

    @media (max-width: 850px) {
      .contact-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class ContactComponent implements OnInit {
  private contactService = inject(ContactService);
  private seoService = inject(SeoService);
  private toastService = inject(ToastService);

  readonly isProduction = environment.production;
  readonly swaggerUrl = `${environment.apiUrl}/swagger`;

  form: ContactForm = {
    name: '',
    email: '',
    subject: '',
    message: ''
  };
  submitting = false;
  submitted = false;
  errorMessage = '';

  ngOnInit(): void {
    this.seoService.removeJsonLd();
    this.seoService.setMetaTags(
      'Contact Us',
      'Get in touch with the TechPulse editorial team for technical inquiries or submissions.',
      undefined,
      '/contact',
      'website'
    );
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    this.errorMessage = '';

    if (this.form.name.trim().length < 2 || !this.form.email.includes('@') ||
        this.form.subject.trim().length < 3 || this.form.message.trim().length < 10) {
      this.errorMessage = 'Please complete all fields (message must be at least 10 characters).';
      return;
    }

    this.submitting = true;
    this.contactService.submitContact(this.form).subscribe({
      next: () => {
        this.submitting = false;
        this.submitted = true;
        this.form = { name: '', email: '', subject: '', message: '' };
        this.toastService.success('Message sent successfully!');
        setTimeout(() => this.submitted = false, 6000);
      },
      error: (err) => {
        this.submitting = false;
        this.errorMessage = err.error?.message || 'Could not send message. Please check your input and try again.';
        this.toastService.error(this.errorMessage);
      }
    });
  }
}
