import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Category, TransactionType } from '../../../core/models/finance.models';
import { CategoryService } from '../../../core/services/category.service';

export interface CategoryDialogData {
  category?: Category;
}

@Component({
  selector: 'app-category-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
  ],
  templateUrl: './category-dialog.component.html',
  styleUrl: './category-dialog.component.css',
})
export class CategoryDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<CategoryDialogComponent>);
  private readonly categoryService = inject(CategoryService);
  protected readonly data = inject<CategoryDialogData | null>(MAT_DIALOG_DATA, {
    optional: true,
  });

  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly isEdit = Boolean(this.data?.category);

  protected readonly form = this.fb.nonNullable.group({
    name: [this.data?.category?.name ?? '', [Validators.required, Validators.pattern(/\S+/)]],
    type: [
      (this.data?.category?.type ?? 'expense') as TransactionType,
      [Validators.required],
    ],
  });

  async save(): Promise<void> {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);

    const { name, type } = this.form.getRawValue();
    const result = this.data?.category
      ? await this.categoryService.updateCategory(this.data.category.id, name, type)
      : await this.categoryService.createCategory(name, type);

    this.saving.set(false);

    if (result.error) {
      this.errorMessage.set(result.error);
      return;
    }

    this.dialogRef.close(true);
  }
}
