import { inject, Service, signal } from '@angular/core';
import { SupabaseService } from '../../services/supabase';
import { AuthService } from './auth.service';
import { Budget } from '../models/finance.models';

export interface BudgetPayload {
  category_id: string;
  period: string;
  limit_amount: number;
}

@Service()
export class BudgetService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly authService = inject(AuthService);

  private readonly budgetsSignal = signal<Budget[]>([]);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);

  readonly budgets = this.budgetsSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  async loadBudgets(): Promise<void> {
    const userId = this.authService.user()?.id;
    if (!userId) {
      this.budgetsSignal.set([]);
      return;
    }

    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    const { data, error } = await this.supabase
      .from('budgets')
      .select(
        'id, user_id, category_id, period, limit_amount, created_at, category:categories(id, name, type)'
      )
      .eq('user_id', userId)
      .order('period', { ascending: false });

    this.loadingSignal.set(false);

    if (error) {
      this.errorSignal.set('No se pudieron cargar los presupuestos.');
      return;
    }

    const normalized = ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
      ...row,
      limit_amount: Number(row['limit_amount']),
      category: Array.isArray(row['category']) ? row['category'][0] : row['category'],
    })) as Budget[];

    this.budgetsSignal.set(normalized);
  }

  async saveBudget(payload: BudgetPayload): Promise<{ error: string | null }> {
    const userId = this.authService.user()?.id;
    if (!userId) {
      return { error: 'Sesión no válida.' };
    }
    if (!Number.isFinite(payload.limit_amount) || payload.limit_amount <= 0) {
      return { error: 'El límite del presupuesto debe ser mayor que cero.' };
    }

    const { data, error } = await this.supabase
      .from('budgets')
      .upsert(
        {
          user_id: userId,
          category_id: payload.category_id,
          period: payload.period,
          limit_amount: payload.limit_amount,
        },
        { onConflict: 'user_id,category_id,period' }
      )
      .select(
        'id, user_id, category_id, period, limit_amount, created_at, category:categories(id, name, type)'
      )
      .single();

    if (error) {
      return { error: 'No se pudo guardar el presupuesto.' };
    }

    const row = data as unknown as Record<string, unknown>;
    const saved: Budget = {
      ...(row as unknown as Budget),
      limit_amount: Number(row['limit_amount']),
      category: Array.isArray(row['category'])
        ? (row['category'][0] as Budget['category'])
        : (row['category'] as Budget['category']),
    };

    this.budgetsSignal.update((list) => {
      const exists = list.some((item) => item.id === saved.id);
      if (exists) {
        return list.map((item) => (item.id === saved.id ? saved : item));
      }
      return [saved, ...list];
    });

    return { error: null };
  }

  async deleteBudget(id: string): Promise<{ error: string | null }> {
    const userId = this.authService.user()?.id;
    if (!userId) {
      return { error: 'Sesión no válida.' };
    }

    const { error } = await this.supabase
      .from('budgets')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      return { error: 'No se pudo eliminar el presupuesto.' };
    }

    this.budgetsSignal.update((list) => list.filter((item) => item.id !== id));
    return { error: null };
  }
}
