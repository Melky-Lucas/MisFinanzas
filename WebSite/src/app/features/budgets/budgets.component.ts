import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Budget } from '../../core/models/finance.models';
import { BudgetService } from '../../core/services/budget.service';
import { CategoryService } from '../../core/services/category.service';
import { TransactionService } from '../../core/services/transaction.service';
import { calculateBudgetProgress } from '../../core/utils/finance-calculations';
import { formatDOP, formatPeriodLabel, getCurrentPeriod } from '../../core/utils/formatters';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { BudgetDialogComponent } from './budget-dialog/budget-dialog.component';

@Component({
  selector: 'app-budgets',
  imports: [
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './budgets.component.html',
  styleUrl: './budgets.component.css',
})
export class BudgetsComponent implements OnInit {
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly budgetService = inject(BudgetService);
  protected readonly categoryService = inject(CategoryService);
  protected readonly transactionService = inject(TransactionService);

  protected readonly selectedPeriod = signal(getCurrentPeriod());
  protected readonly formatDOP = formatDOP;
  protected readonly formatPeriodLabel = formatPeriodLabel;

  protected readonly periodProgress = computed(() => {
    const period = this.selectedPeriod();
    const txs = this.transactionService.transactions();
    return this.budgetService
      .budgets()
      .filter((budget) => budget.period === period)
      .map((budget) => calculateBudgetProgress(budget, txs));
  });

  async ngOnInit(): Promise<void> {
    await Promise.all([
      this.categoryService.loadCategories(),
      this.budgetService.loadBudgets(),
      this.transactionService.loadTransactions(),
    ]);
  }

  openCreateBudget(): void {
    const ref = this.dialog.open(BudgetDialogComponent, {
      data: {
        categories: this.categoryService.expenseCategories(),
        period: this.selectedPeriod(),
      },
    });

    ref.afterClosed().subscribe((saved) => {
      if (saved) {
        this.snackBar.open('Presupuesto guardado correctamente.', 'Cerrar', { duration: 3000 });
      }
    });
  }

  confirmDeleteBudget(budget: Budget): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Eliminar presupuesto',
        message: `¿Seguro que deseas eliminar el presupuesto de "${
          budget.category?.name ?? 'esta categoría'
        }"?`,
      },
    });

    ref.afterClosed().subscribe(async (confirmed) => {
      if (!confirmed) {
        return;
      }

      const result = await this.budgetService.deleteBudget(budget.id);
      if (result.error) {
        this.snackBar.open(result.error, 'Cerrar', { duration: 4000 });
      } else {
        this.snackBar.open('Presupuesto eliminado.', 'Cerrar', { duration: 3000 });
      }
    });
  }
}
