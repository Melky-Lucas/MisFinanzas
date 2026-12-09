import { computed, inject, Service, signal } from '@angular/core';
import { SupabaseService } from '../../services/supabase';
import { AuthService } from './auth.service';
import { Category, TransactionType } from '../models/finance.models';

@Service()
export class CategoryService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly authService = inject(AuthService);

  private readonly categoriesSignal = signal<Category[]>([]);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);

  readonly categories = this.categoriesSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  readonly expenseCategories = computed(() =>
    this.categoriesSignal().filter((category) => category.type === 'expense')
  );
  readonly incomeCategories = computed(() =>
    this.categoriesSignal().filter((category) => category.type === 'income')
  );

  async loadCategories(): Promise<void> {
    const userId = this.authService.user()?.id;
    if (!userId) {
      this.categoriesSignal.set([]);
      return;
    }

    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    const { data, error } = await this.supabase
      .from('categories')
      .select('id, user_id, name, type, created_at')
      .eq('user_id', userId)
      .order('name', { ascending: true });

    this.loadingSignal.set(false);

    if (error) {
      this.errorSignal.set('No se pudieron cargar las categorías.');
      return;
    }

    this.categoriesSignal.set((data ?? []) as Category[]);
  }

  async createCategory(name: string, type: TransactionType): Promise<{ error: string | null }> {
    const userId = this.authService.user()?.id;
    const cleanName = name.trim();

    if (!userId) {
      return { error: 'Sesión no válida.' };
    }
    if (!cleanName) {
      return { error: 'El nombre de la categoría no puede estar vacío.' };
    }

    const { data, error } = await this.supabase
      .from('categories')
      .insert({ user_id: userId, name: cleanName, type })
      .select('id, user_id, name, type, created_at')
      .single();

    if (error) {
      return { error: 'No se pudo crear la categoría.' };
    }

    this.categoriesSignal.update((list) =>
      [...list, data as Category].sort((a, b) => a.name.localeCompare(b.name, 'es'))
    );
    return { error: null };
  }

  async updateCategory(
    id: string,
    name: string,
    type: TransactionType
  ): Promise<{ error: string | null }> {
    const userId = this.authService.user()?.id;
    const cleanName = name.trim();

    if (!userId) {
      return { error: 'Sesión no válida.' };
    }
    if (!cleanName) {
      return { error: 'El nombre de la categoría no puede estar vacío.' };
    }

    const { data, error } = await this.supabase
      .from('categories')
      .update({ name: cleanName, type })
      .eq('id', id)
      .eq('user_id', userId)
      .select('id, user_id, name, type, created_at')
      .single();

    if (error) {
      return { error: 'No se pudo actualizar la categoría.' };
    }

    this.categoriesSignal.update((list) =>
      list
        .map((item) => (item.id === id ? (data as Category) : item))
        .sort((a, b) => a.name.localeCompare(b.name, 'es'))
    );
    return { error: null };
  }

  async deleteCategory(id: string): Promise<{ error: string | null }> {
    const userId = this.authService.user()?.id;
    if (!userId) {
      return { error: 'Sesión no válida.' };
    }

    const { error } = await this.supabase
      .from('categories')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      if (error.code === '23503') {
        return {
          error: 'No puedes eliminar esta categoría porque tiene movimientos asociados.',
        };
      }
      return { error: 'No se pudo eliminar la categoría.' };
    }

    this.categoriesSignal.update((list) => list.filter((item) => item.id !== id));
    return { error: null };
  }
}
