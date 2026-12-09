import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent),
    title: 'Iniciar sesión | Mis Finanzas',
  },
  {
    path: 'registro',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/register/register.component').then((m) => m.RegisterComponent),
    title: 'Registro | Mis Finanzas',
  },
  {
    path: 'app/resumen',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./components/home/home-component').then((m) => m.HomeComponent),
    title: 'Resumen | Mis Finanzas',
  },
  { path: '**', redirectTo: 'login' },
];
