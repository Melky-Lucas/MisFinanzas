import { Component, inject, OnInit } from '@angular/core';
import { SupabaseService } from '../../services/supabase';

@Component({
  selector: 'app-home',
  standalone: true,
  template: `<button (click)="login()">Enviar enlace de acceso</button>`,
})
export class HomeComponent implements OnInit {
  private supabaseService = inject(SupabaseService);

  async ngOnInit() {
    const { data, error } = await this.supabaseService.getItems('profiles');
    if (!error) {
      console.log(data);
    }
  }

  async login() {
    const { error } = await this.supabaseService.signInWithEmail('correo@ejemplo.com');
    if (error) {
      console.error(error.message);
    }
  }
}
