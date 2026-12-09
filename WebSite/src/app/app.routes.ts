import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'registro', pathMatch: 'full' },
  {
    path: 'registro',
    loadComponent: () =>
      import('./features/auth/register/register.component').then((m) => m.RegisterComponent),
    title: 'Registro | Mis Finanzas',
  },
  {
    path: 'home',
    loadComponent: () =>
      import('./components/home/home-component').then((m) => m.HomeComponent),
    title: 'Home',
  },
];
