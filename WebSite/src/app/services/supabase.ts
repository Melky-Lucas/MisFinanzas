import { Service } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../enviroments/enviroment.prod';

@Service()
export class SupabaseService {
  private supabase: SupabaseClient;

  constructor() {
    this.supabase = createClient(
      environment.supabaseUrl,
      environment.supabaseKey
    );
  }

  // Ejemplo: leer filas de una tabla
  getItems(table: string) {
    return this.supabase.from(table).select('*');
  }

  // Ejemplo: insertar un registro
  addItem(table: string, payload: Record<string, unknown>) {
    return this.supabase.from(table).insert(payload);
  }

  // Ejemplo: iniciar sesión con correo (Magic Link / OTP)
  signInWithEmail(email: string) {
    return this.supabase.auth.signInWithOtp({ email });
  }

  // Escuchar cambios de sesión
  onAuthStateChange(
    callback: Parameters<SupabaseClient['auth']['onAuthStateChange']>[0]
  ) {
    return this.supabase.auth.onAuthStateChange(callback);
  }
}
