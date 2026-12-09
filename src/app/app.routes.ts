import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./cliente/cliente.component').then(m => m.ClienteComponent) },
  { path: 'admin', loadComponent: () => import('./admin/admin.component').then(m => m.AdminComponent) },
  { path: '**', redirectTo: '' }
];
