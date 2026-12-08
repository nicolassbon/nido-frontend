import { Routes } from '@angular/router';
import { authChildGuard, authGuard, guestGuard } from './core/guards/auth';
import { premiumGuard } from './core/guards/premium';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./features/landing/landing').then((m) => m.Landing), pathMatch: 'full', canActivate: [guestGuard] },
  { path: 'login',           loadComponent: () => import('./features/auth/login/login').then((m) => m.Login) },
  { path: 'registro',        loadComponent: () => import('./features/auth/register/register').then((m) => m.Register) },
  { path: 'olvidaste-contrasena', loadComponent: () => import('./features/auth/forgot-password/forgot-password').then((m) => m.ForgotPassword) },
  { path: 'restablecer-contrasena', loadComponent: () => import('./features/auth/reset-password/reset-password').then((m) => m.ResetPassword) },
  { path: 'crear-hogar',     loadComponent: () => import('./features/household/create-household/create-household').then((m) => m.CreateHousehold), canActivate: [authGuard] },
  { path: 'equipamiento', loadComponent: () => import('./features/onboarding/equipment-step/equipment-step').then((m) => m.EquipmentStep), canActivate: [authGuard] },
  { path: 'finalizar-hogar', loadComponent: () => import('./features/onboarding/wellness-step/wellness-step').then((m) => m.WellnessStep), canActivate: [authGuard] },
  { path: 'invitacion',      loadComponent: () => import('./features/household/accept-invitation/accept-invitation').then((m) => m.AcceptInvitation) },
  {
    path: '',
    loadComponent: () => import('./core/layout/layout').then((m) => m.Layout),
    canActivateChild: [authChildGuard],
    children: [
      { path: '', redirectTo: 'inicio', pathMatch: 'full' },
      { path: 'inicio', loadComponent: () => import('./features/home/home/home').then((m) => m.Home) },
      { path: 'recetas', loadComponent: () => import('./features/recipes/recipes/recipes').then((m) => m.Recipes) },
      { path: 'recetas/:id',    loadComponent: () => import('./features/recipes/recipe-detail/recipe-detail').then((m) => m.RecipeDetail)  },
      { path: 'alacena',        loadComponent: () => import('./features/alacena/alacena/alacena').then((m) => m.Alacena)       },
      { path: 'alacena/escanear-ticket', loadComponent: () => import('./features/alacena/ticket-scan/ticket-scan').then((m) => m.TicketScan), canActivate: [premiumGuard] },
      { path: 'alacena/:id/informacion-nutricional', loadComponent: () => import('./features/alacena/nutrition-scan/nutrition-scan').then((m) => m.NutritionScan), canActivate: [premiumGuard] },
      { path: 'alacena/:id',    loadComponent: () => import('./features/alacena/product-detail/product-detail').then((m) => m.ProductDetail) },
      { path: 'lista-compras',  loadComponent: () => import('./features/lista-compras/lista-compras').then((m) => m.ListaCompras)  },
      { path: 'electrodomesticos', loadComponent: () => import('./features/electrodomesticos/electrodomesticos').then((m) => m.Electrodomesticos) },
      { path: 'estadisticas', loadComponent: () => import('./features/estadisticas/estadisticas').then((m) => m.Estadisticas) },
      { path: 'perfil', loadComponent: () => import('./features/perfil/perfil').then((m) => m.PerfilComponent) },
      { path: 'configuracion', loadComponent: () => import('./features/configuracion/configuracion').then((m) => m.Configuracion) },
      { path: 'agregar-producto', loadComponent: () => import('./features/agregar-producto/agregar-producto').then((m) => m.AgregarProducto) },
      { path: 'finanzas', loadComponent: () => import('./features/finanzas/finanzas/finanzas').then((m) => m.Finanzas) },
      { path: 'tareas', loadComponent: () => import('./features/tareas/tareas').then((m) => m.Tareas) },
      { path: 'notificaciones', loadComponent: () => import('./features/notificaciones/notificaciones').then((m) => m.Notificaciones) },
      { path: 'planificador', loadComponent: () => import('./features/planificador/planificador/planificador').then((m) => m.Planificador) },
    ],
  },
  { path: '**', redirectTo: '' },
];
