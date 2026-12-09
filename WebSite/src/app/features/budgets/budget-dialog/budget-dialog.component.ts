import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Category } from '../../../core/models/finance.models';
import { BudgetService } from '../../../core/services/budget.service';
import { getCurrentPeriod } from '../../../core/utils/formatters';

export interface BudgetDialogData {
  categories: Category[];
  period?: string;
}

@Component({
  selector: 'app-budget-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
  ],
  templateUrl: './budget-dialog.component.html',
  styleUrl: './budget-dialog.component.css',
})
export class BudgetDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<BudgetDialogComponent>);
  private readonly budgetService = inject(BudgetService);
  protected readonly data = inject<BudgetDialogData>(MAT_DIALOG_DATA);

  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    category_id: ['', [Validators.required]],
    period: [this.data.period ?? getCurrentPeriod(), [Validators.required]],
    limit_amount: [null as unknown as number, [Validators.required, Validators.min(0.01)]],
  });

  async save(): Promise<void> {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);

    const raw = this.form.getRawValue();
    const result = await this.budgetService.saveBudget({
      category_id: raw.category_id,
      period: raw.period,
      limit_amount: Number(raw.limit_amount),
    });

    this.saving.set(false);

    if (result.error) {
      this.errorMessage.set(result.error);
      return;
    }

    this.dialogRef.close(true);
  }
}
