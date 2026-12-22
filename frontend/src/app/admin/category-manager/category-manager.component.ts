import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CategoryService } from '../../core/services/category.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { Category, CreateCategoryRequest } from '../../core/models/blog.models';

@Component({
  selector: 'app-category-manager',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="category-page">
      <header class="page-header">
        <div>
          <h1>Category Management</h1>
          <p>Organize blog articles into categories with custom color badges & icons.</p>
        </div>
      </header>

      <div class="category-grid">
        <!-- Add / Edit Category Form -->
        <div class="form-card glass-card">
          <h3>{{ editingId ? 'Edit Category' : 'Add New Category' }}</h3>

          <form (submit)="onSave($event)">
            <div class="form-group">
              <label class="form-label">Category Name</label>
              <input type="text" [(ngModel)]="form.name" name="name" required minlength="2" placeholder="e.g. Cloud & DevOps" class="form-input" />
            </div>

            <div class="form-group">
              <label class="form-label">Description</label>
              <textarea [(ngModel)]="form.description" name="desc" rows="3" placeholder="Category brief overview..." class="form-textarea"></textarea>
            </div>

            <div class="form-group">
              <label class="form-label">Color Code</label>
              <input type="color" [(ngModel)]="form.colorCode" name="color" class="form-input color-picker" />
            </div>

            <div class="form-group">
              <label class="form-label">Icon (RemixIcon)</label>
              <input type="text" [(ngModel)]="form.icon" name="icon" required placeholder="code / server / layout" class="form-input" />
            </div>

            <div class="form-actions">
              @if (editingId) {
                <button (click)="resetForm()" type="button" class="btn btn-secondary btn-sm">Cancel</button>
              }
              <button type="submit" class="btn btn-primary btn-sm">
                {{ editingId ? 'Update Category' : 'Create Category' }}
              </button>
            </div>
          </form>
        </div>

        <!-- Categories List -->
        <div class="list-card glass-card">
          <div class="table-wrap">
            <table class="admin-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Slug</th>
                  <th>Posts</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (c of categories; track c.id) {
                  <tr>
                    <td>
                      <div class="cat-badge-preview">
                        <span class="color-dot" [style.background-color]="c.colorCode"></span>
                        <strong>{{ c.name }}</strong>
                      </div>
                    </td>
                    <td><code>{{ c.slug }}</code></td>
                    <td>{{ c.postCount }}</td>
                    <td class="actions-cell">
                      <button (click)="editCategory(c)" class="btn-action" title="Edit"><i class="ri-edit-line"></i></button>
                      <button (click)="deleteCategory(c)" class="btn-action btn-delete" title="Delete"><i class="ri-delete-bin-line"></i></button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-header { margin-bottom: 2rem; }
    .page-header h1 { font-size: 1.8rem; margin-bottom: 0.3rem; }
    .page-header p { color: var(--text-secondary); font-size: 0.9rem; }

    .category-grid { display: grid; grid-template-columns: 360px 1fr; gap: 2rem; }
    .form-card { padding: 1.75rem; }
    .form-card h3 { margin-bottom: 1.25rem; }
    .color-picker { height: 42px; cursor: pointer; padding: 0.2rem 0.5rem; }
    .form-actions { display: flex; gap: 0.5rem; justify-content: flex-end; margin-top: 1rem; }

    .list-card { padding: 1.5rem; }
    .table-wrap { overflow-x: auto; }
    .admin-table { width: 100%; border-collapse: collapse; font-size: 0.92rem; }
    .admin-table th, .admin-table td { padding: 0.9rem 1rem; text-align: left; border-bottom: 1px solid var(--border-color); }
    .admin-table th { color: var(--text-muted); font-weight: 600; font-size: 0.82rem; text-transform: uppercase; }
    .cat-badge-preview { display: flex; align-items: center; gap: 0.5rem; }
    .color-dot { width: 12px; height: 12px; border-radius: 50%; display: inline-block; }
    .actions-cell { display: flex; gap: 0.5rem; }
    .btn-action { background: none; border: none; font-size: 1.1rem; color: var(--text-secondary); cursor: pointer; }
    .btn-action:hover { color: var(--accent-primary); }
    .btn-delete:hover { color: #ef4444; }
    @media (max-width: 900px) { .category-grid { grid-template-columns: 1fr; } }
  `]
})
export class CategoryManagerComponent implements OnInit {
  private categoryService = inject(CategoryService);
  private toastService = inject(ToastService);
  private confirmService = inject(ConfirmService);

  categories: Category[] = [];
  editingId: number | null = null;

  form: CreateCategoryRequest = {
    name: '',
    description: '',
    colorCode: '#6366f1',
    icon: 'folder'
  };

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.categoryService.getCategories().subscribe({
      next: res => this.categories = res,
      error: () => this.toastService.error('Could not load categories.')
    });
  }

  editCategory(cat: Category): void {
    this.editingId = cat.id;
    this.form = {
      name: cat.name,
      description: cat.description || '',
      colorCode: cat.colorCode,
      icon: cat.icon
    };
  }

  resetForm(): void {
    this.editingId = null;
    this.form = { name: '', description: '', colorCode: '#6366f1', icon: 'folder' };
  }

  onSave(event: Event): void {
    event.preventDefault();
    if (!this.form.name.trim()) return;

    if (this.editingId) {
      this.categoryService.updateCategory(this.editingId, this.form).subscribe({
        next: () => {
          this.toastService.success('Category updated.');
          this.resetForm();
          this.loadCategories();
        },
        error: err => this.toastService.error(err.error?.message || 'Failed to update category.')
      });
    } else {
      this.categoryService.createCategory(this.form).subscribe({
        next: () => {
          this.toastService.success('Category created.');
          this.resetForm();
          this.loadCategories();
        },
        error: err => this.toastService.error(err.error?.message || 'Failed to create category.')
      });
    }
  }

  async deleteCategory(cat: Category): Promise<void> {
    const confirmed = await this.confirmService.confirm({
      title: 'Delete Category',
      message: `Are you sure you want to delete "${cat.name}"?`,
      confirmText: 'Delete',
      danger: true
    });
    if (!confirmed) return;

    this.categoryService.deleteCategory(cat.id).subscribe({
      next: () => {
        this.toastService.success('Category deleted.');
        this.loadCategories();
      },
      error: err => this.toastService.error(err.error?.message || 'Could not delete category.')
    });
  }
}
