import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { appConfig } from '../../../app.config';
import { Finanzas } from './finanzas';
import { GastoResponse, FacturaResponse } from '../finanzas-api.service';
import { of } from 'rxjs';
import { signal } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { PaywallService } from '../../../core/servicios/paywall';
import { vi } from 'vitest';

describe('Finanzas', () => {
  let fixture: ComponentFixture<Finanzas>;
  let component: Finanzas;
  let authService: any;
  let paywallService: any;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Finanzas],
      providers: [
        ...appConfig.providers,
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            getNombre: () => 'Nico',
            getUserId: () => 'u1',
            isPremium: vi.fn(() => true),
          },
        },
        {
          provide: PaywallService,
          useValue: {
            open: vi.fn(),
            close: vi.fn(),
            isOpen: signal(false),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Finanzas);
    component = fixture.componentInstance;
    authService = TestBed.inject(AuthService);
    paywallService = TestBed.inject(PaywallService);
  });

  it('se crea correctamente', () => {
    expect(component).toBeTruthy();
  });

  // ── skeleton de carga ─────────────────────────────────────────────────────

  it('muestra el skeleton accesible en lugar del spinner mientras cargan los datos', () => {
    component['isLoading'].set(true);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('[data-skeleton="finanzas"] [aria-busy="true"]')).not.toBeNull();
    expect(el.textContent).toContain('Cargando…');
    expect(el.textContent).not.toContain('Gasto total del mes');
  });

  it('reemplaza el skeleton por el contenido cuando terminan de cargar los datos', () => {
    component['isLoading'].set(true);
    fixture.detectChanges();
    component['isLoading'].set(false);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('[data-skeleton="finanzas"]')).toBeNull();
    expect(el.textContent).toContain('Gasto total del mes');
  });

  // ── pctVsMesAnterior ──────────────────────────────────────────────────────

  it('pctVsMesAnterior devuelve null cuando el mes anterior es cero', () => {
    component['totalMesAnterior'].set(0);
    component['totalMesActual'].set(1000);

    expect(component['pctVsMesAnterior']()).toBeNull();
  });

  it('pctVsMesAnterior calcula correctamente un aumento positivo', () => {
    component['totalMesAnterior'].set(1000);
    component['totalMesActual'].set(1200);

    expect(component['pctVsMesAnterior']()).toBe(20);
  });

  it('pctVsMesAnterior calcula correctamente una baja negativa', () => {
    component['totalMesAnterior'].set(1000);
    component['totalMesActual'].set(700);

    expect(component['pctVsMesAnterior']()).toBe(-30);
  });

  // ── gastosPorCategoria ────────────────────────────────────────────────────

  it('gastosPorCategoria agrupa y suma los montos por categoría', () => {
    component['gastosMesActual'].set([
      makeGasto(1000, 'Comida'),
      makeGasto(500,  'Comida'),
      makeGasto(300,  'Transporte'),
    ]);

    const result = component['gastosPorCategoria']();
    expect(result['Comida']).toBe(1500);
    expect(result['Transporte']).toBe(300);
  });

  it('gastosPorCategoria asigna categoría null a Otros', () => {
    component['gastosMesActual'].set([makeGasto(200, null)]);

    const result = component['gastosPorCategoria']();
    expect(result['Otros']).toBe(200);
  });

  // ── facturasActivas ───────────────────────────────────────────────────────

  it('facturasActivas filtra las facturas ya pagadas', () => {
    component['facturas'].set([
      makeFactura('f1', false),
      makeFactura('f2', true),
      makeFactura('f3', false),
    ]);

    const activas = component['facturasActivas']();
    expect(activas.length).toBe(2);
    expect(activas.map(f => f.id)).toEqual(['f1', 'f3']);
  });

  // ── gastoFormValid ────────────────────────────────────────────────────────

  it('gastoFormValid es false cuando el monto es null', () => {
    component['gastoForm'] = { monto: null, descripcion: '', categoria: '', fecha: '2026-01-15', pagadoPorId: '', esCompartido: true, participantesIds: [] };

    expect(component['gastoFormValid']()).toBe(false);
  });

  it('gastoFormValid es false cuando el monto es cero', () => {
    component['gastoForm'] = { monto: 0, descripcion: '', categoria: '', fecha: '2026-01-15', pagadoPorId: '', esCompartido: true, participantesIds: [] };

    expect(component['gastoFormValid']()).toBe(false);
  });

  it('gastoFormValid es true cuando el monto es mayor a cero y hay fecha', () => {
    component['gastoForm'] = { monto: 100, descripcion: '', categoria: '', fecha: '2026-01-15', pagadoPorId: '', esCompartido: true, participantesIds: [] };

    expect(component['gastoFormValid']()).toBe(true);
  });

  // ── facturaFormValid ──────────────────────────────────────────────────────

  it('facturaFormValid es false cuando el nombre está vacío', () => {
    component['facturaForm'] = { nombre: '', tipo: 'servicio', monto: null, fechaVencimiento: '', archivo: null };

    expect(component['facturaFormValid']()).toBe(false);
  });

  it('facturaFormValid es true cuando nombre y tipo están completos', () => {
    component['facturaForm'] = { nombre: 'Internet', tipo: 'servicio', monto: null, fechaVencimiento: '', archivo: null };

    expect(component['facturaFormValid']()).toBe(true);
  });

  // ── diasParaVencerLabel ───────────────────────────────────────────────────

  it('diasParaVencerLabel devuelve cadena vacía para null', () => {
    expect(component['diasParaVencerLabel'](null)).toBe('');
  });

  it('diasParaVencerLabel devuelve "Vencida" para días negativos', () => {
    expect(component['diasParaVencerLabel'](-1)).toBe('Vencida');
  });

  it('diasParaVencerLabel devuelve "Vence hoy" para cero días', () => {
    expect(component['diasParaVencerLabel'](0)).toBe('Vence hoy');
  });

  it('diasParaVencerLabel devuelve "Vence mañana" para un día', () => {
    expect(component['diasParaVencerLabel'](1)).toBe('Vence mañana');
  });

  it('diasParaVencerLabel devuelve el texto con días cuando son varios', () => {
    expect(component['diasParaVencerLabel'](5)).toBe('Vence en 5 días');
  });

  // ── diasColor ─────────────────────────────────────────────────────────────

  it('diasColor devuelve muted para null', () => {
    expect(component['diasColor'](null)).toBe('text-nido-muted');
  });

  it('diasColor devuelve rojo fuerte para facturas vencidas', () => {
    expect(component['diasColor'](-1)).toBe('text-red-500');
    expect(component['diasColor'](0)).toBe('text-red-500');
  });

  it('diasColor devuelve rojo suave para 1 a 3 días', () => {
    expect(component['diasColor'](3)).toBe('text-red-400');
  });

  it('diasColor devuelve ámbar para 4 a 7 días', () => {
    expect(component['diasColor'](7)).toBe('text-amber-500');
  });

  it('diasColor devuelve muted para más de 7 días', () => {
    expect(component['diasColor'](10)).toBe('text-nido-muted');
  });

  // ── balanceLabel ──────────────────────────────────────────────────────────

  it('balanceLabel antepone + para balance positivo', () => {
    expect(component['balanceLabel'](1000)).toContain('+');
  });

  it('balanceLabel no antepone + para balance negativo', () => {
    const label = component['balanceLabel'](-500);
    expect(label).not.toContain('++');
  });

  // ── balanceColor ──────────────────────────────────────────────────────────

  it('balanceColor devuelve verde para balance positivo', () => {
    expect(component['balanceColor'](100)).toBe('text-emerald-600');
  });

  it('balanceColor devuelve verde para balance en cero', () => {
    expect(component['balanceColor'](0)).toBe('text-emerald-600');
  });

  it('balanceColor devuelve rojo para balance negativo', () => {
    expect(component['balanceColor'](-100)).toBe('text-red-500');
  });

  // ── potencialBarWidth ─────────────────────────────────────────────────────

  it('potencialBarWidth devuelve 0 cuando el total es cero', () => {
    expect(component['potencialBarWidth'](500, 0)).toBe(0);
  });

  it('potencialBarWidth calcula el porcentaje correcto', () => {
    expect(component['potencialBarWidth'](500, 1000)).toBe(50);
  });

  it('potencialBarWidth devuelve 100 cuando el potencial iguala al total', () => {
    expect(component['potencialBarWidth'](1000, 1000)).toBe(100);
  });

  // ── insightBorderColor ────────────────────────────────────────────────────

  it('insightBorderColor devuelve rojo para alertas', () => {
    expect(component['insightBorderColor']('alerta')).toBe('#b44c3c');
  });

  it('insightBorderColor devuelve ámbar para tendencias', () => {
    expect(component['insightBorderColor']('tendencia')).toBe('#B48B6A');
  });

  it('insightBorderColor devuelve verde para positivos', () => {
    expect(component['insightBorderColor']('positivo')).toBe('#4a7c59');
  });

  // ── pctCategoria ──────────────────────────────────────────────────────────

  it('pctCategoria devuelve 0 cuando el total del mes es cero', () => {
    component['totalMesActual'].set(0);

    expect(component['pctCategoria']('Comida')).toBe(0);
  });

  it('pctCategoria calcula el porcentaje correcto sobre el total', () => {
    component['totalMesActual'].set(1000);
    component['gastosMesActual'].set([
      makeGasto(750, 'Comida'),
      makeGasto(250, 'Transporte'),
    ]);

    expect(component['pctCategoria']('Comida')).toBe(75);
    expect(component['pctCategoria']('Transporte')).toBe(25);
  });

  // ── formatFecha ───────────────────────────────────────────────────────────

  it('formatFecha convierte una fecha ISO a formato "DD mes"', () => {
    expect(component['formatFecha']('2026-01-15')).toBe('15 ene');
    expect(component['formatFecha']('2026-12-31')).toBe('31 dic');
  });

  // ── absPct ────────────────────────────────────────────────────────────────

  it('absPct devuelve el valor absoluto de un número positivo', () => {
    expect(component['absPct'](30)).toBe(30);
  });

  it('absPct devuelve el valor absoluto de un número negativo', () => {
    expect(component['absPct'](-83)).toBe(83);
  });

  // ── openEditGastoModal ────────────────────────────────────────────────────

  it('openEditGastoModal pre-carga el formulario y activa el modo edición', () => {
    const gasto = makeGasto(1500, 'Comida');

    component['openEditGastoModal'](gasto);

    expect(component['editingGasto']()).toEqual(gasto);
    expect(component['gastoForm'].monto).toBe(1500);
    expect(component['gastoForm'].categoria).toBe('Comida');
    expect(component['gastoForm'].pagadoPorId).toBe('u1');
    expect(component['showGastoModal']()).toBe(true);
  });

  it('closeGastoModal limpia el gasto en edición', () => {
    component['editingGasto'].set(makeGasto(500, null));
    component['showGastoModal'].set(true);

    component['closeGastoModal']();

    expect(component['editingGasto']()).toBeNull();
    expect(component['showGastoModal']()).toBe(false);
  });

  // ── openPresupuestoModal ──────────────────────────────────────────────────

  it('openPresupuestoModal deja presupuestoMonto en null cuando no hay presupuesto', () => {
    component['presupuesto'].set(null);

    component['openPresupuestoModal']();

    expect(component['presupuestoMonto']).toBeNull();
    expect(component['showPresupuestoModal']()).toBe(true);
  });

  it('openPresupuestoModal carga el monto del presupuesto existente', () => {
    component['presupuesto'].set({ monto: 5000, gastoActual: 1000, restante: 4000, anio: 2026, mes: 6 });

    component['openPresupuestoModal']();

    expect(component['presupuestoMonto']).toBe(5000);
  });

  // ── closePresupuestoModal ─────────────────────────────────────────────────

  it('closePresupuestoModal cierra el modal de presupuesto', () => {
    component['showPresupuestoModal'].set(true);

    component['closePresupuestoModal']();

    expect(component['showPresupuestoModal']()).toBe(false);
  });

  // ── toggleModoAhorro Gating ───────────────────────────────────────────────

  it('no ejecuta setModoAhorro y abre paywall si el usuario no es premium', () => {
    authService.isPremium.mockReturnValue(false);
    const setModoAhorroSpy = vi.spyOn(component['finanzasApi'], 'setModoAhorro');

    component['toggleModoAhorro']();

    expect(setModoAhorroSpy).not.toHaveBeenCalled();
    expect(paywallService.open).toHaveBeenCalled();
  });

  it('ejecuta setModoAhorro si el usuario es premium', () => {
    authService.isPremium.mockReturnValue(true);
    const setModoAhorroSpy = vi.spyOn(component['finanzasApi'], 'setModoAhorro').mockReturnValue(of({ activo: true }));

    component['toggleModoAhorro']();

    expect(setModoAhorroSpy).toHaveBeenCalled();
    expect(paywallService.open).not.toHaveBeenCalled();
  });
});

// ── carga inicial según plan (S7) ─────────────────────────────────────────

describe('Finanzas · carga inicial de modo ahorro según el plan (S7)', () => {
  let authService: { isPremium: ReturnType<typeof vi.fn> };
  let httpMock: HttpTestingController;
  let consoleError: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    authService = { isPremium: vi.fn(() => true) };
    await TestBed.configureTestingModule({
      imports: [Finanzas],
      providers: [
        ...appConfig.providers,
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            getNombre: () => 'Nico',
            getUserId: () => 'u1',
            getToken: () => null,
            isPremium: authService.isPremium,
          },
        },
        { provide: PaywallService, useValue: { open: vi.fn(), close: vi.fn(), isOpen: signal(false) } },
      ],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
    consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => consoleError.mockRestore());

  function crear(isPremium: boolean): Finanzas {
    authService.isPremium.mockReturnValue(isPremium);
    const f = TestBed.createComponent(Finanzas);
    return f.componentInstance;
  }

  function responderResto(): void {
    for (const req of httpMock.match(r => r.url.includes('/finanzas/gastos'))) req.flush({ gastos: [], totalPeriodo: 0 });
    httpMock.expectOne(r => r.url.includes('/finanzas/balance')).flush({ miembros: [], totalPeriodo: 0, totalPersonal: 0, deudas: [] });
    httpMock.expectOne(r => r.url.includes('/hogares/miembros')).flush([]);
    httpMock.expectOne(r => r.url.includes('/finanzas/facturas')).flush([]);
    httpMock.expectOne(r => r.url.includes('/finanzas/presupuesto')).flush({ monto: null, gastoActual: 0, restante: null, anio: 2026, mes: 1 });
  }

  it('Free: no llama a GET /finanzas/modo-ahorro, carga el resto y deja modo ahorro apagado sin errores', () => {
    const c = crear(false);

    httpMock.expectNone(r => r.url.endsWith('/finanzas/modo-ahorro'));
    responderResto();

    expect(c['modoAhorro']()).toBe(false);
    expect(c['isLoading']()).toBe(false);
    httpMock.expectNone(r => r.url.includes('/finanzas/modo-ahorro'));
    expect(consoleError).not.toHaveBeenCalled();
    httpMock.verify();
  });

  it('Premium: llama a GET /finanzas/modo-ahorro y, si está activo, carga potencial, insights y alacena', () => {
    const c = crear(true);

    const req = httpMock.expectOne(r => r.url.endsWith('/finanzas/modo-ahorro'));
    expect(req.request.method).toBe('GET');
    req.flush({ activo: true });
    responderResto();

    expect(c['modoAhorro']()).toBe(true);
    httpMock.expectOne(r => r.url.endsWith('/finanzas/modo-ahorro/potencial')).flush({ totalPotencial: 0, periodoBaseMeses: 3, categorias: [] });
    httpMock.expectOne(r => r.url.endsWith('/finanzas/modo-ahorro/insights')).flush({ insights: [] });
    httpMock.expectOne(r => r.url.endsWith('/finanzas/modo-ahorro/alacena')).flush({ productosDestacados: [], recetasSugeridas: [], totalProductosEnCasa: 0 });
    expect(c['modoAhorroLoading']()).toBe(false);
    expect(consoleError).not.toHaveBeenCalled();
    httpMock.verify();
  });

  it('Premium con 403 del endpoint (entitlement desfasado): modo ahorro queda apagado, termina de cargar y no registra console.error', () => {
    const c = crear(true);

    httpMock.expectOne(r => r.url.endsWith('/finanzas/modo-ahorro')).flush(null, { status: 403, statusText: 'Forbidden' });
    responderResto();

    expect(c['modoAhorro']()).toBe(false);
    expect(c['isLoading']()).toBe(false);
    httpMock.expectNone(r => r.url.includes('/finanzas/modo-ahorro/'));
    expect(consoleError).not.toHaveBeenCalled();
    httpMock.verify();
  });
});

// ── Helpers de test ───────────────────────────────────────────────────────────

function makeGasto(monto: number, categoria: string | null): GastoResponse {
  return {
    id: crypto.randomUUID(),
    monto,
    descripcion: null,
    categoria,
    fecha: '2026-01-15',
    pagadoPorId: 'u1',
    pagadoPorNombre: 'Ana',
    createdAt: '',
    facturaId: null,
    esCompartido: true,
    participantesIds: [],
  };
}

function makeFactura(id: string, pagada: boolean): FacturaResponse {
  return {
    id,
    nombre: 'Luz',
    tipo: 'servicio',
    monto: null,
    fechaVencimiento: null,
    archivoUrl: null,
    pagada,
    diasParaVencer: null,
    creadoPor: 'u1',
    creadoPorNombre: 'Ana',
    createdAt: '',
  };
}
