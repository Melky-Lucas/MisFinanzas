import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { BudgetService } from '../../core/services/budget.service';
import { TransactionService } from '../../core/services/transaction.service';
import {
  calculateBudgetProgress,
  calculateMonthlySummary,
} from '../../core/utils/finance-calculations';
import { formatDOP, formatPeriodLabel, getCurrentPeriod } from '../../core/utils/formatters';

interface CategoryBreakdownItem {
  name: string;
  amount: number;
  percentage: number;
}

@Component({
  selector: 'app-dashboard',
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit {
  protected readonly transactionService = inject(TransactionService);
  protected readonly budgetService = inject(BudgetService);

  protected readonly selectedPeriod = signal(getCurrentPeriod());
  protected readonly formatDOP = formatDOP;
  protected readonly formatPeriodLabel = formatPeriodLabel;

  protected readonly summary = computed(() =>
    calculateMonthlySummary(this.transactionService.transactions(), this.selectedPeriod())
  );

  protected readonly monthTransactions = computed(() => {
    const period = this.selectedPeriod();
    return this.transactionService
      .transactions()
      .filter((tx) => tx.transaction_date.startsWith(period));
  });

  protected readonly recentTransactions = computed(() => this.monthTransactions().slice(0, 5));

  protected readonly expenseBreakdown = computed<CategoryBreakdownItem[]>(() => {
    const expenses = this.monthTransactions().filter((tx) => tx.type === 'expense');
    const total = expenses.reduce((sum, tx) => sum + Number(tx.amount), 0);
    if (total <= 0) {
      return [];
    }

    const totalsByCategory = new Map<string, number>();
    for (const tx of expenses) {
      const name = tx.category?.name ?? 'Sin categoría';
      totalsByCategory.set(name, (totalsByCategory.get(name) ?? 0) + Number(tx.amount));
    }

    return Array.from(totalsByCategory.entries())
      .map(([name, amount]) => ({
        name,
        amount,
        percentage: Math.round((amount / total) * 100),
      }))
      .sort((a, b) => b.amount - a.amount);
  });

  protected readonly budgetAlerts = computed(() => {
    const period = this.selectedPeriod();
    const txs = this.transactionService.transactions();
    return this.budgetService
      .budgets()
      .filter((budget) => budget.period === period)
      .map((budget) => calculateBudgetProgress(budget, txs));
  });

  async ngOnInit(): Promise<void> {
    await Promise.all([
      this.transactionService.loadTransactions(),
      this.budgetService.loadBudgets(),
    ]);
  }
}
