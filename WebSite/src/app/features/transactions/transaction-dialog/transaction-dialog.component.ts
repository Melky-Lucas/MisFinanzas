import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Category, Transaction, TransactionType } from '../../../core/models/finance.models';
import { TransactionService } from '../../../core/services/transaction.service';
import { getTodayIsoDate } from '../../../core/utils/formatters';

export interface TransactionDialogData {
  type: TransactionType;
  categories: Category[];
  transaction?: Transaction;
}

@Component({
  selector: 'app-transaction-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
  ],
  templateUrl: './transaction-dialog.component.html',
  styleUrl: './transaction-dialog.component.css',
})
export class TransactionDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<TransactionDialogComponent>);
  private readonly transactionService = inject(TransactionService);
  protected readonly data = inject<TransactionDialogData>(MAT_DIALOG_DATA);

  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly isEdit = Boolean(this.data.transaction);
  protected readonly activeType = signal<TransactionType>(
    this.data.transaction?.type ?? this.data.type
  );

  protected readonly filteredCategories = computed(() =>
    this.data.categories.filter((cat) => cat.type === this.activeType())
  );

  protected readonly form = this.fb.nonNullable.group({
    amount: [
      this.data.transaction?.amount ?? (null as unknown as number),
      [Validators.required, Validators.min(0.01)],
    ],
    category_id: [this.data.transaction?.category_id ?? '', [Validators.required]],
    transaction_date: [
      this.data.transaction?.transaction_date ?? getTodayIsoDate(),
      [Validators.required],
    ],
    description: [this.data.transaction?.description ?? ''],
  });

  async save(): Promise<void> {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);

    const raw = this.form.getRawValue();
    const payload = {
      type: this.activeType(),
      amount: Number(raw.amount),
      category_id: raw.category_id,
      transaction_date: raw.transaction_date,
      description: raw.description,
    };

    const result = this.data.transaction
      ? await this.transactionService.updateTransaction(this.data.transaction.id, payload)
      : await this.transactionService.createTransaction(payload);

    this.saving.set(false);

    if (result.error) {
      this.errorMessage.set(result.error);
      return;
    }

    this.dialogRef.close(true);
  }
}
