import {
  calculateBudgetProgress,
  calculateMonthlySummary,
  filterTransactions,
} from './finance-calculations';
import { Budget, Transaction } from '../models/finance.models';

const SAMPLE_TRANSACTIONS: Transaction[] = [
  {
    id: '1',
    user_id: 'u1',
    category_id: 'cat-salary',
    type: 'income',
    amount: 50000,
    description: 'Salario mensual',
    transaction_date: '2026-12-01',
  },
  {
    id: '2',
    user_id: 'u1',
    category_id: 'cat-food',
    type: 'expense',
    amount: 4000,
    description: 'Supermercado',
    transaction_date: '2026-12-03',
  },
  {
    id: '3',
    user_id: 'u1',
    category_id: 'cat-food',
    type: 'expense',
    amount: 4500,
    description: 'Restaurante',
    transaction_date: '2026-12-05',
  },
  {
    id: '4',
    user_id: 'u1',
    category_id: 'cat-transport',
    type: 'expense',
    amount: 2000,
    description: 'Combustible',
    transaction_date: '2026-11-28',
  },
];

describe('finance-calculations', () => {
  it('calculates monthly income, expense and balance for a given period', () => {
    const summary = calculateMonthlySummary(SAMPLE_TRANSACTIONS, '2026-12');

    expect(summary.totalIncome).toBe(50000);
    expect(summary.totalExpense).toBe(8500);
    expect(summary.balance).toBe(41500);
  });

  it('marks budget progress as warning when consumption reaches 80%', () => {
    const budget: Budget = {
      id: 'b1',
      user_id: 'u1',
      category_id: 'cat-food',
      period: '2026-12',
      limit_amount: 10000,
    };

    const progress = calculateBudgetProgress(budget, SAMPLE_TRANSACTIONS);

    expect(progress.spent).toBe(8500);
    expect(progress.remaining).toBe(1500);
    expect(progress.percentage).toBe(85);
    expect(progress.status).toBe('warning');
  });

  it('marks budget progress as exceeded when consumption reaches or exceeds 100%', () => {
    const budget: Budget = {
      id: 'b2',
      user_id: 'u1',
      category_id: 'cat-food',
      period: '2026-12',
      limit_amount: 8000,
    };

    const progress = calculateBudgetProgress(budget, SAMPLE_TRANSACTIONS);

    expect(progress.spent).toBe(8500);
    expect(progress.remaining).toBe(-500);
    expect(progress.percentage).toBe(106);
    expect(progress.status).toBe('exceeded');
  });

  it('filters transactions by date range, category and type', () => {
    const filtered = filterTransactions(SAMPLE_TRANSACTIONS, {
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      categoryId: 'cat-food',
      type: 'expense',
    });

    expect(filtered).toHaveLength(2);
    expect(filtered.every((tx) => tx.category_id === 'cat-food')).toBe(true);
  });
});
