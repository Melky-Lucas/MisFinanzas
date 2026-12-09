import {
  Budget,
  BudgetProgress,
  MonthlySummary,
  Transaction,
  TransactionFilter,
} from '../models/finance.models';

export function calculateMonthlySummary(
  transactions: Transaction[],
  period: string
): MonthlySummary {
  const inPeriod = transactions.filter((tx) => tx.transaction_date.startsWith(period));

  const totalIncome = inPeriod
    .filter((tx) => tx.type === 'income')
    .reduce((sum, tx) => sum + Number(tx.amount), 0);

  const totalExpense = inPeriod
    .filter((tx) => tx.type === 'expense')
    .reduce((sum, tx) => sum + Number(tx.amount), 0);

  return {
    period,
    totalIncome,
    totalExpense,
    balance: totalIncome - totalExpense,
  };
}

export function calculateBudgetProgress(
  budget: Budget,
  transactions: Transaction[]
): BudgetProgress {
  const spent = transactions
    .filter(
      (tx) =>
        tx.type === 'expense' &&
        tx.category_id === budget.category_id &&
        tx.transaction_date.startsWith(budget.period)
    )
    .reduce((sum, tx) => sum + Number(tx.amount), 0);

  const limit = Number(budget.limit_amount);
  const remaining = limit - spent;
  const percentage = limit > 0 ? Math.round((spent / limit) * 100) : 0;

  let status: BudgetProgress['status'] = 'ok';
  if (percentage >= 100) {
    status = 'exceeded';
  } else if (percentage >= 80) {
    status = 'warning';
  }

  return {
    budget,
    spent,
    remaining,
    percentage,
    status,
  };
}

export function filterTransactions(
  transactions: Transaction[],
  filter: TransactionFilter
): Transaction[] {
  return transactions.filter((tx) => {
    if (filter.type !== 'all' && tx.type !== filter.type) {
      return false;
    }
    if (filter.categoryId && tx.category_id !== filter.categoryId) {
      return false;
    }
    if (filter.startDate && tx.transaction_date < filter.startDate) {
      return false;
    }
    if (filter.endDate && tx.transaction_date > filter.endDate) {
      return false;
    }
    return true;
  });
}
