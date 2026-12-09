import { inject, PLATFORM_ID, Service } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../enviroments/enviroment.prod';

@Service()
export class SupabaseService {
  private readonly platformId = inject(PLATFORM_ID);
  readonly client: SupabaseClient;

  constructor() {
    const isBrowser = isPlatformBrowser(this.platformId);
    this.client = createClient(environment.supabaseUrl, environment.supabaseKey, {
      auth: {
        persistSession: isBrowser,
        autoRefreshToken: isBrowser,
        detectSessionInUrl: isBrowser,
      },
    });
  }
}
