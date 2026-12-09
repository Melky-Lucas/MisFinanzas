export type TransactionType = 'income' | 'expense';

export interface UserProfile {
  id: string;
  full_name: string | null;
  currency: string;
  created_at?: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  type: TransactionType;
  created_at?: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  category_id: string;
  type: TransactionType;
  amount: number;
  description: string | null;
  transaction_date: string;
  created_at?: string;
  category?: Pick<Category, 'id' | 'name' | 'type'>;
}

export interface Budget {
  id: string;
  user_id: string;
  category_id: string;
  period: string; // Formato YYYY-MM
  limit_amount: number;
  created_at?: string;
  category?: Pick<Category, 'id' | 'name' | 'type'>;
}

export interface BudgetProgress {
  budget: Budget;
  spent: number;
  remaining: number;
  percentage: number;
  status: 'ok' | 'warning' | 'exceeded';
}

export interface MonthlySummary {
  period: string;
  totalIncome: number;
  totalExpense: number;
  balance: number;
}

export interface TransactionFilter {
  startDate: string;
  endDate: string;
  categoryId: string;
  type: TransactionType | 'all';
}

export const DEFAULT_CATEGORIES: Array<{ name: string; type: TransactionType }> = [
  { name: 'Alimentación', type: 'expense' },
  { name: 'Transporte', type: 'expense' },
  { name: 'Servicios', type: 'expense' },
  { name: 'Ocio', type: 'expense' },
  { name: 'Salario', type: 'income' },
  { name: 'Freelance', type: 'income' },
  { name: 'Otros ingresos', type: 'income' },
];
