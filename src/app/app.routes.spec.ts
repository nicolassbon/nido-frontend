import '@angular/compiler';
import { describe, expect, it } from 'vitest';
import { routes } from './app.routes';
import type { Route } from '@angular/router';
import { authChildGuard, authGuard, guestGuard } from './core/guards/auth';
import { premiumGuard } from './core/guards/premium';
import { Layout } from './core/layout/layout';
import { Landing } from './features/landing/landing';
import { Login } from './features/auth/login/login';
import { Register } from './features/auth/register/register';
import { Home } from './features/home/home/home';
import { TicketScan } from './features/alacena/ticket-scan/ticket-scan';
import { NutritionScan } from './features/alacena/nutrition-scan/nutrition-scan';
import { ProductDetail } from './features/alacena/product-detail/product-detail';
import { Planificador } from './features/planificador/planificador/planificador';

// Cold runs transform and import every lazy chunk; the 5 s default is too tight.
const LAZY_IMPORT_TIMEOUT_MS = 60_000;

const layoutChildren = (): Route[] =>
  routes.find((route) => route.path === '' && route.children !== undefined)?.children ?? [];

const resolveComponent = async (route: Route | undefined): Promise<unknown> => {
  expect(route?.component).toBeUndefined();
  expect(route?.loadComponent).toBeTypeOf('function');
  return (route?.loadComponent as () => Promise<unknown>)();
};

describe('app routes', () => {
  it('keeps login and register public', () => {
    expect(routes.find((route) => route.path === 'login')?.canActivate).toBeUndefined();
    expect(routes.find((route) => route.path === 'registro')?.canActivate).toBeUndefined();
  });

  it('protects onboarding routes that depend on authenticated user context', () => {
    expect(routes.find((route) => route.path === 'crear-hogar')?.canActivate).toEqual([authGuard]);
    expect(routes.find((route) => route.path === 'finalizar-hogar')?.canActivate).toEqual([authGuard]);
  });

  it('protects layout children with the child auth guard', () => {
    expect(routes.find((route) => route.path === '' && route.children !== undefined)?.canActivateChild).toEqual([authChildGuard]);
  });

  it('renders configuracion inside the authenticated layout shell', () => {
    const layoutRoute = routes.find((route) => route.path === '' && route.children !== undefined);
    expect(layoutRoute?.children?.some((route) => route.path === 'configuracion')).toBe(true);
    expect(routes.find((route) => route.path === 'configuracion')).toBeUndefined();
  });

  it('declares nutrition scan before the generic product detail route', () => {
    const layoutRoute = routes.find((route) => route.path === '' && route.children !== undefined);
    const children = layoutRoute?.children ?? [];
    const nutritionIndex = children.findIndex((route) => route.path === 'alacena/:id/informacion-nutricional');
    const detailIndex = children.findIndex((route) => route.path === 'alacena/:id');

    expect(nutritionIndex).toBeGreaterThanOrEqual(0);
    expect(detailIndex).toBeGreaterThanOrEqual(0);
    expect(nutritionIndex).toBeLessThan(detailIndex);
  });

  it('lazy loads every routed component instead of bundling it in the initial chunk', () => {
    const allRoutes = [...routes, ...layoutChildren()];
    const routed = allRoutes.filter((route) => route.redirectTo === undefined);

    expect(routed.length).toBeGreaterThan(0);
    for (const route of routed) {
      expect(route.component, `route "${route.path}" must not eagerly import its component`).toBeUndefined();
      expect(route.loadComponent, `route "${route.path}" must use loadComponent`).toBeTypeOf('function');
    }
  });

  it('resolves lazy routes to the expected components', async () => {
    const children = layoutChildren();

    expect(await resolveComponent(routes.find((r) => r.path === ''  && r.pathMatch === 'full'))).toBe(Landing);
    expect(await resolveComponent(routes.find((r) => r.path === 'login'))).toBe(Login);
    expect(await resolveComponent(routes.find((r) => r.path === 'registro'))).toBe(Register);
    expect(await resolveComponent(routes.find((r) => r.path === '' && r.children !== undefined))).toBe(Layout);
    expect(await resolveComponent(children.find((r) => r.path === 'inicio'))).toBe(Home);
    expect(await resolveComponent(children.find((r) => r.path === 'planificador'))).toBe(Planificador);
    expect(await resolveComponent(children.find((r) => r.path === 'alacena/:id'))).toBe(ProductDetail);
    expect(await resolveComponent(children.find((r) => r.path === 'alacena/escanear-ticket'))).toBe(TicketScan);
    expect(await resolveComponent(children.find((r) => r.path === 'alacena/:id/informacion-nutricional'))).toBe(NutritionScan);
  }, LAZY_IMPORT_TIMEOUT_MS);

  it('resolves all 27 lazy routes to a component class', async () => {
    const topLevel = routes.filter((route) => route.redirectTo === undefined);
    const children = layoutChildren().filter((route) => route.redirectTo === undefined);
    const expectedKeys = [
      '', 'login', 'registro', 'olvidaste-contrasena', 'restablecer-contrasena', 'crear-hogar',
      'equipamiento', 'finalizar-hogar', 'invitacion', 'layout', 'inicio', 'recetas', 'recetas/:id',
      'alacena', 'alacena/escanear-ticket', 'alacena/:id/informacion-nutricional', 'alacena/:id',
      'lista-compras', 'electrodomesticos', 'estadisticas', 'perfil', 'configuracion',
      'agregar-producto', 'finanzas', 'tareas', 'notificaciones', 'planificador',
    ];
    const keyOf = (route: Route): string => (route.children !== undefined ? 'layout' : (route.path ?? ''));

    const routed = [...topLevel, ...children];
    expect(routed).toHaveLength(27);
    expect(routed.map(keyOf).sort()).toEqual([...expectedKeys].sort());

    const components = (await Promise.all(routed.map((route) => resolveComponent(route)))) as { ɵcmp?: unknown }[];
    const resolved = new Set<unknown>();
    components.forEach((component, index) => {
      const route = routed[index];
      expect(component, `route "${route.path}" must resolve to a component class`).toBeTypeOf('function');
      expect(component.ɵcmp, `route "${route.path}" must resolve to a component`).toBeDefined();
      resolved.add(component);
    });
    expect(resolved.size, 'every route resolves to its own component').toBe(27);
  }, LAZY_IMPORT_TIMEOUT_MS);

  it('keeps guards and redirects unchanged', () => {
    const children = layoutChildren();

    expect(routes.find((r) => r.path === '' && r.pathMatch === 'full')?.canActivate).toEqual([guestGuard]);
    expect(children.find((r) => r.path === 'alacena/escanear-ticket')?.canActivate).toEqual([premiumGuard]);
    expect(children.find((r) => r.path === 'alacena/:id/informacion-nutricional')?.canActivate).toEqual([premiumGuard]);
    expect(children.find((r) => r.path === '' )).toMatchObject({ redirectTo: 'inicio', pathMatch: 'full' });
    expect(routes.find((r) => r.path === '**')).toMatchObject({ redirectTo: '' });
  });
});
