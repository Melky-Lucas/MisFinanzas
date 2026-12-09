import { computed, inject, PLATFORM_ID, Service, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Session, User } from '@supabase/supabase-js';
import { SupabaseService } from '../../services/supabase';
import { DEFAULT_CATEGORIES } from '../models/finance.models';

export interface AuthResult {
  error: string | null;
  needsEmailConfirmation?: boolean;
}

@Service()
export class AuthService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly platformId = inject(PLATFORM_ID);

  private readonly sessionSignal = signal<Session | null>(null);
  private readonly initializedSignal = signal(false);
  private initPromise: Promise<void> | null = null;

  readonly session = this.sessionSignal.asReadonly();
  readonly user = computed<User | null>(() => this.sessionSignal()?.user ?? null);
  readonly isAuthenticated = computed(() => Boolean(this.sessionSignal()?.user));
  readonly isInitialized = this.initializedSignal.asReadonly();

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.supabase.auth.onAuthStateChange((_event, session) => {
        this.sessionSignal.set(session);
        this.initializedSignal.set(true);
      });
    }
  }

  async ensureInitialized(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) {
      this.initializedSignal.set(true);
      return;
    }

    if (this.initializedSignal()) {
      return;
    }

    if (!this.initPromise) {
      this.initPromise = this.supabase.auth
        .getSession()
        .then(({ data }) => {
          this.sessionSignal.set(data.session ?? null);
        })
        .catch(() => {
          this.sessionSignal.set(null);
        })
        .finally(() => {
          this.initializedSignal.set(true);
        });
    }

    await this.initPromise;
  }

  async register(email: string, password: string, fullName: string): Promise<AuthResult> {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();

    const { data, error } = await this.supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: cleanName,
        },
      },
    });

    if (error) {
      return { error: this.translateAuthError(error.message) };
    }

    if (data.session) {
      this.sessionSignal.set(data.session);
      await this.seedInitialUserData(data.session.user.id, cleanName);
      return { error: null, needsEmailConfirmation: false };
    }

    return { error: null, needsEmailConfirmation: true };
  }

  async login(email: string, password: string): Promise<AuthResult> {
    const { data, error } = await this.supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) {
      return { error: this.translateAuthError(error.message) };
    }

    this.sessionSignal.set(data.session);
    if (data.user) {
      await this.ensureDefaultCategories(data.user.id);
    }

    return { error: null };
  }

  async logout(): Promise<{ error: string | null }> {
    const { error } = await this.supabase.auth.signOut();
    if (error) {
      return { error: this.translateAuthError(error.message) };
    }

    this.sessionSignal.set(null);
    return { error: null };
  }

  private async seedInitialUserData(userId: string, fullName: string): Promise<void> {
    await this.supabase.from('profiles').upsert(
      {
        id: userId,
        full_name: fullName || null,
        currency: 'RD$',
      },
      { onConflict: 'id' }
    );

    await this.ensureDefaultCategories(userId);
  }

  private async ensureDefaultCategories(userId: string): Promise<void> {
    const { count, error } = await this.supabase
      .from('categories')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId);

    if (error || (count ?? 0) > 0) {
      return;
    }

    const payload = DEFAULT_CATEGORIES.map((category) => ({
      user_id: userId,
      name: category.name,
      type: category.type,
    }));

    await this.supabase.from('categories').insert(payload);
  }

  private translateAuthError(message: string): string {
    const normalized = message.toLowerCase();

    if (normalized.includes('already registered') || normalized.includes('already exists')) {
      return 'Este correo ya está registrado. Intenta iniciar sesión.';
    }
    if (normalized.includes('invalid login credentials')) {
      return 'Correo o contraseña incorrectos.';
    }
    if (normalized.includes('email not confirmed')) {
      return 'Debes confirmar tu correo antes de iniciar sesión.';
    }
    if (normalized.includes('password should be at least')) {
      return 'La contraseña debe tener al menos 6 caracteres.';
    }
    if (normalized.includes('invalid email') || normalized.includes('unable to validate email')) {
      return 'El formato del correo electrónico no es válido.';
    }

    return 'Ocurrió un error de autenticación. Intenta nuevamente.';
  }
}
