import { TestBed } from '@angular/core/testing';
import { NEVER, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';
import { appConfig } from '../../../app.config';
import { Home } from './home';
import { DashboardApiService, DashboardResponse } from './dashboard-api.service';
import { InsightsApiService } from '../insights/insights-api.service';

const emptyDashboard: DashboardResponse = {
  alacena: { productosEnStock: 0, productosPorVencerEstaSemana: 0, productosPorVencer: [] },
  recetas: { recetasGuardadas: 0, recetasSugeridas: 0, recetasCocinadas: 0, destacadas: [] },
  finanzas: { gastoMensual: 0, presupuestoRestante: null },
  tareas: { tareasPendientes: 0, tareasCompletadas: 0 },
};

const filledDashboard: DashboardResponse = {
  alacena: {
    productosEnStock: 12,
    productosPorVencerEstaSemana: 1,
    productosPorVencer: [
      { id: 'p1', nombre: 'Leche entera', imagenUrl: null, diasParaVencer: 2, vencimientoLabel: '2 dias' },
    ],
  },
  recetas: {
    recetasGuardadas: 3,
    recetasSugeridas: 8,
    recetasCocinadas: 2,
    destacadas: [{ id: 'r1', nombre: 'Tarta de verduras', imagenUrl: null, disponibilidadPorcentaje: 80 }],
  },
  finanzas: { gastoMensual: 1500, presupuestoRestante: null },
  tareas: { tareasPendientes: 1, tareasCompletadas: 4 },
};

describe('Home', () => {
  let summary$: Subject<DashboardResponse>;

  beforeEach(async () => {
    summary$ = new Subject<DashboardResponse>();

    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [
        ...appConfig.providers,
        { provide: DashboardApiService, useValue: { getSummary: () => summary$ } },
        { provide: InsightsApiService, useValue: { getForHogar: () => NEVER } },
      ],
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(Home);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should keep local category icon assets on the frontend', () => {
    const fixture = TestBed.createComponent(Home);
    const component = fixture.componentInstance as unknown as { resolveImageUrl(url: string): string };

    expect(component.resolveImageUrl('/assets/icons/categorias/lacteos.svg'))
      .toBe('/assets/icons/categorias/lacteos.svg');
  });

  describe('loading skeletons', () => {
    it('shows an accessible skeleton for the stats strip and each card while data loads', () => {
      const fixture = TestBed.createComponent(Home);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      const placeholders = el.querySelectorAll('[data-skeleton]');
      expect(Array.from(placeholders).map(p => p.getAttribute('data-skeleton')))
        .toEqual(['home-stats', 'home-alacena', 'home-recetas']);
      expect(el.querySelectorAll('[aria-busy="true"]').length).toBeGreaterThan(0);
      expect(el.textContent).toContain('Cargando…');
      expect(el.textContent).not.toContain('Ver todo');
    });

    it('replaces the skeletons with the real content once data arrives', () => {
      const fixture = TestBed.createComponent(Home);
      fixture.detectChanges();

      summary$.next(filledDashboard);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      expect(el.querySelector('[data-skeleton]')).toBeNull();
      expect(el.textContent).toContain('Leche entera');
      expect(el.textContent).toContain('Tarta de verduras');
      expect(el.textContent).toContain('Recetas Cocinadas');
    });

    it('keeps the empty states when the dashboard has no data', () => {
      const fixture = TestBed.createComponent(Home);
      fixture.detectChanges();

      summary$.next(emptyDashboard);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      expect(el.querySelector('[data-skeleton]')).toBeNull();
      expect(el.textContent).toContain('No hay productos por vencer esta semana.');
      expect(el.textContent).toContain('Todavía no hay recetas para destacar.');
    });

    it('keeps the error state and drops the skeletons when loading fails', () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      TestBed.overrideProvider(DashboardApiService, {
        useValue: { getSummary: () => throwError(() => new Error('boom')) },
      });
      const fixture = TestBed.createComponent(Home);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      expect(el.querySelector('[data-skeleton]')).toBeNull();
      expect(el.textContent).toContain('No Pudimos Cargar El Resumen Del Hogar.');
      expect(consoleError).toHaveBeenCalled();
      consoleError.mockRestore();
    });
  });
});
