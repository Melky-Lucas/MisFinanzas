import { Component, inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Transaction, TransactionType } from '../../core/models/finance.models';
import { CategoryService } from '../../core/services/category.service';
import { TransactionService } from '../../core/services/transaction.service';
import { formatDOP } from '../../core/utils/formatters';
import { TransactionDialogComponent } from './transaction-dialog/transaction-dialog.component';

@Component({
  selector: 'app-transactions',
  imports: [MatButtonModule, MatCardModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './transactions.component.html',
  styleUrl: './transactions.component.css',
})
export class TransactionsComponent implements OnInit {
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly transactionService = inject(TransactionService);
  protected readonly categoryService = inject(CategoryService);

  protected readonly formatDOP = formatDOP;

  async ngOnInit(): Promise<void> {
    await Promise.all([
      this.categoryService.loadCategories(),
      this.transactionService.loadTransactions(),
    ]);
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
}
