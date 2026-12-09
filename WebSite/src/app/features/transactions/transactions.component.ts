import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  Transaction,
  TransactionFilter,
  TransactionType,
} from '../../core/models/finance.models';
import { CategoryService } from '../../core/services/category.service';
import { TransactionService } from '../../core/services/transaction.service';
import { filterTransactions } from '../../core/utils/finance-calculations';
import { formatDOP } from '../../core/utils/formatters';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { TransactionDialogComponent } from './transaction-dialog/transaction-dialog.component';

const EMPTY_FILTER: TransactionFilter = {
  startDate: '',
  endDate: '',
  categoryId: '',
  type: 'all',
};

@Component({
  selector: 'app-transactions',
  imports: [
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
  ],
  templateUrl: './transactions.component.html',
  styleUrl: './transactions.component.css',
})
export class TransactionsComponent implements OnInit {
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly transactionService = inject(TransactionService);
  protected readonly categoryService = inject(CategoryService);

  protected readonly formatDOP = formatDOP;

  protected readonly startDate = signal('');
  protected readonly endDate = signal('');
  protected readonly categoryId = signal('');
  protected readonly typeFilter = signal<TransactionType | 'all'>('all');

  protected readonly filteredTransactions = computed(() =>
    filterTransactions(this.transactionService.transactions(), {
      startDate: this.startDate(),
      endDate: this.endDate(),
      categoryId: this.categoryId(),
      type: this.typeFilter(),
    })
  );

  protected readonly filteredIncome = computed(() =>
    this.filteredTransactions()
      .filter((tx) => tx.type === 'income')
      .reduce((sum, tx) => sum + Number(tx.amount), 0)
  );

  protected readonly filteredExpense = computed(() =>
    this.filteredTransactions()
      .filter((tx) => tx.type === 'expense')
      .reduce((sum, tx) => sum + Number(tx.amount), 0)
  );

  protected readonly filteredBalance = computed(
    () => this.filteredIncome() - this.filteredExpense()
  );

  protected readonly hasActiveFilters = computed(
    () =>
      Boolean(this.startDate()) ||
      Boolean(this.endDate()) ||
      Boolean(this.categoryId()) ||
      this.typeFilter() !== 'all'
  );

  async ngOnInit(): Promise<void> {
    await Promise.all([
      this.categoryService.loadCategories(),
      this.transactionService.loadTransactions(),
    ]);
  }

  clearFilters(): void {
    this.startDate.set(EMPTY_FILTER.startDate);
    this.endDate.set(EMPTY_FILTER.endDate);
    this.categoryId.set(EMPTY_FILTER.categoryId);
    this.typeFilter.set(EMPTY_FILTER.type);
  }

  openCreateTransaction(type: TransactionType): void {
    const ref = this.dialog.open(TransactionDialogComponent, {
      data: {
        type,
        categories: this.categoryService.categories(),
      },
    });

    ref.afterClosed().subscribe((saved) => {
      if (saved) {
        const label = type === 'income' ? 'Ingreso' : 'Gasto';
        this.snackBar.open(`${label} registrado correctamente.`, 'Cerrar', { duration: 3000 });
      }
    });
  }

  openEditTransaction(transaction: Transaction): void {
    const ref = this.dialog.open(TransactionDialogComponent, {
      data: {
        type: transaction.type,
        categories: this.categoryService.categories(),
        transaction,
      },
    });

    ref.afterClosed().subscribe((saved) => {
      if (saved) {
        this.snackBar.open('Movimiento actualizado correctamente.', 'Cerrar', { duration: 3000 });
      }
    });
  }

  confirmDeleteTransaction(transaction: Transaction): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Eliminar movimiento',
        message: `¿Seguro que deseas eliminar este ${
          transaction.type === 'income' ? 'ingreso' : 'gasto'
        } de ${formatDOP(transaction.amount)}?`,
      },
    });

    ref.afterClosed().subscribe(async (confirmed) => {
      if (!confirmed) {
        return;
      }

      const result = await this.transactionService.deleteTransaction(transaction.id);
      if (result.error) {
        this.snackBar.open(result.error, 'Cerrar', { duration: 4000 });
      } else {
        this.snackBar.open('Movimiento eliminado.', 'Cerrar', { duration: 3000 });
      }
    });
  }
}
