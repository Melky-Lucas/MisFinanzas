import { computed, inject, Service, signal } from '@angular/core';
import { SupabaseService } from '../../services/supabase';
import { AuthService } from './auth.service';
import { Transaction, TransactionType } from '../models/finance.models';

export interface TransactionPayload {
  category_id: string;
  type: TransactionType;
  amount: number;
  description: string | null;
  transaction_date: string;
}

@Service()
export class TransactionService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly authService = inject(AuthService);

  private readonly transactionsSignal = signal<Transaction[]>([]);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);

  readonly transactions = this.transactionsSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  readonly totalIncome = computed(() =>
    this.transactionsSignal()
      .filter((tx) => tx.type === 'income')
      .reduce((sum, tx) => sum + Number(tx.amount), 0)
  );

  readonly totalExpense = computed(() =>
    this.transactionsSignal()
      .filter((tx) => tx.type === 'expense')
      .reduce((sum, tx) => sum + Number(tx.amount), 0)
  );

  readonly balance = computed(() => this.totalIncome() - this.totalExpense());

  async loadTransactions(): Promise<void> {
    const userId = this.authService.user()?.id;
    if (!userId) {
      this.transactionsSignal.set([]);
      return;
    }

    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    const { data, error } = await this.supabase
      .from('transactions')
      .select(
        'id, user_id, category_id, type, amount, description, transaction_date, created_at, category:categories(id, name, type)'
      )
      .eq('user_id', userId)
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false });

    this.loadingSignal.set(false);

    if (error) {
      this.errorSignal.set('No se pudieron cargar los movimientos.');
      return;
    }

    const normalized = ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
      ...row,
      amount: Number(row['amount']),
      category: Array.isArray(row['category']) ? row['category'][0] : row['category'],
    })) as Transaction[];

    this.transactionsSignal.set(normalized);
  }

  async createTransaction(payload: TransactionPayload): Promise<{ error: string | null }> {
    const userId = this.authService.user()?.id;
    if (!userId) {
      return { error: 'Sesión no válida.' };
    }
    if (!Number.isFinite(payload.amount) || payload.amount <= 0) {
      return { error: 'El monto debe ser mayor que cero.' };
    }

    const { data, error } = await this.supabase
      .from('transactions')
      .insert({
        user_id: userId,
        category_id: payload.category_id,
        type: payload.type,
        amount: payload.amount,
        description: payload.description?.trim() || null,
        transaction_date: payload.transaction_date,
      })
      .select(
        'id, user_id, category_id, type, amount, description, transaction_date, created_at, category:categories(id, name, type)'
      )
      .single();

    if (error) {
      return { error: 'No se pudo guardar el movimiento.' };
    }

    const row = data as unknown as Record<string, unknown>;
    const created: Transaction = {
      ...(row as unknown as Transaction),
      amount: Number(row['amount']),
      category: Array.isArray(row['category'])
        ? (row['category'][0] as Transaction['category'])
        : (row['category'] as Transaction['category']),
    };

    this.transactionsSignal.update((list) =>
      [created, ...list].sort((a, b) => b.transaction_date.localeCompare(a.transaction_date))
    );
    return { error: null };
  }

  async updateTransaction(
    id: string,
    payload: TransactionPayload
  ): Promise<{ error: string | null }> {
    const userId = this.authService.user()?.id;
    if (!userId) {
      return { error: 'Sesión no válida.' };
    }
    if (!Number.isFinite(payload.amount) || payload.amount <= 0) {
      return { error: 'El monto debe ser mayor que cero.' };
    }

    const { data, error } = await this.supabase
      .from('transactions')
      .update({
        category_id: payload.category_id,
        type: payload.type,
        amount: payload.amount,
        description: payload.description?.trim() || null,
        transaction_date: payload.transaction_date,
      })
      .eq('id', id)
      .eq('user_id', userId)
      .select(
        'id, user_id, category_id, type, amount, description, transaction_date, created_at, category:categories(id, name, type)'
      )
      .single();

    if (error) {
      return { error: 'No se pudo actualizar el movimiento.' };
    }

    const row = data as unknown as Record<string, unknown>;
    const updated: Transaction = {
      ...(row as unknown as Transaction),
      amount: Number(row['amount']),
      category: Array.isArray(row['category'])
        ? (row['category'][0] as Transaction['category'])
        : (row['category'] as Transaction['category']),
    };

    this.transactionsSignal.update((list) =>
      list
        .map((item) => (item.id === id ? updated : item))
        .sort((a, b) => b.transaction_date.localeCompare(a.transaction_date))
    );
    return { error: null };
  }

  async deleteTransaction(id: string): Promise<{ error: string | null }> {
    const userId = this.authService.user()?.id;
    if (!userId) {
      return { error: 'Sesión no válida.' };
    }

    const { error } = await this.supabase
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      return { error: 'No se pudo eliminar el movimiento.' };
    }

    this.transactionsSignal.update((list) => list.filter((item) => item.id !== id));
    return { error: null };
  }
}
