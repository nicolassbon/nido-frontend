import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../core/auth/auth.service';
import { HogaresApiService } from '../household/hogares-api.service';
import { TareasApiService, type GamificacionProgresoResponse, type TareaResponse } from './services/tareas-api.service';
import { Tareas } from './tareas';

const progress = (overrides: Partial<GamificacionProgresoResponse> = {}): GamificacionProgresoResponse => ({
  usuarioId: 'user-1',
  currentXp: 120,
  currentLevel: 2,
  currentLevelThresholdXp: 100,
  currentLevelNombre: 'Aprendiz',
  nextLevel: 3,
  nextLevelNombre: 'Ayudante',
  nextThresholdXp: 180,
  xpToNextLevel: 60,
  hasNextLevel: true,
  ...overrides,
});

function makeTarea(overrides: Partial<TareaResponse> = {}): TareaResponse {
  return {
    id: overrides.id ?? 'tarea-default',
    titulo: overrides.titulo ?? 'Tarea de prueba',
    descripcion: overrides.descripcion ?? null,
    estado: overrides.estado ?? 'pendiente',
    fechaLimite: overrides.fechaLimite ?? null,
    fechaCompletado: overrides.fechaCompletado ?? null,
    creadoPor: overrides.creadoPor ?? 'usuario-1',
    creadoPorNombre: overrides.creadoPorNombre ?? 'Leandro',
    completadoPor: overrides.completadoPor ?? null,
    completadoPorNombre: overrides.completadoPorNombre ?? null,
    asignadoA: overrides.asignadoA ?? null,
    vencida: overrides.vencida ?? false,
    createdAt: overrides.createdAt ?? '2026-06-18T10:00:00Z',
    xpOtorgado: overrides.xpOtorgado ?? null,
  };
}

describe('Tareas', () => {
  let component: Tareas;
  let fixture: ComponentFixture<Tareas>;
  let mockTareasApi: ReturnType<typeof createMockTareasApi>;
  let mockHogaresApi: ReturnType<typeof createMockHogaresApi>;
  let mockAuthService: ReturnType<typeof createMockAuthService>;
  let mockRouter: ReturnType<typeof createMockRouter>;

  function createMockTareasApi() {
    return {
      getMisTareas: vi.fn().mockReturnValue(of([])),
      getTareas: vi.fn().mockReturnValue(of([])),
      getDistribucionSemanal: vi.fn().mockReturnValue(of({ dias: [] })),
      getProgreso: vi.fn().mockReturnValue(of(progress())),
      completarTarea: vi.fn().mockReturnValue(of(makeTarea({ id: 't-1', estado: 'completada', xpOtorgado: 30 }))),
      deleteTarea: vi.fn().mockReturnValue(of(void 0)),
      asignarTarea: vi.fn().mockReturnValue(of(makeTarea({ id: 't-1' }))),
    };
  }

  function createMockHogaresApi() {
    return {
      getMiembros: vi.fn().mockReturnValue(of([])),
    };
  }

  function createMockAuthService() {
    return {
      getUserId: vi.fn().mockReturnValue('user-1'),
    };
  }

  function createMockRouter() {
    return {
      navigate: vi.fn(),
    };
  }

  beforeEach(async () => {
    mockTareasApi = createMockTareasApi();
    mockHogaresApi = createMockHogaresApi();
    mockAuthService = createMockAuthService();
    mockRouter = createMockRouter();

    await TestBed.configureTestingModule({
      imports: [Tareas],
      providers: [
        { provide: TareasApiService, useValue: mockTareasApi },
        { provide: HogaresApiService, useValue: mockHogaresApi },
        { provide: AuthService, useValue: mockAuthService },
        { provide: Router, useValue: mockRouter },
        {
          provide: ActivatedRoute,
          useValue: {
            queryParams: of({}),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Tareas);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('loading skeleton', () => {
    it('shows the accessible skeleton instead of bare text while the tasks load', () => {
      const pending = new Subject<TareaResponse[]>();
      mockTareasApi.getTareas.mockReturnValue(pending);
      component['cargarDatos']();
      fixture.detectChanges();

      const element: HTMLElement = fixture.nativeElement;
      expect(element.querySelector('[data-skeleton="tareas"] [aria-busy="true"]')).not.toBeNull();
      expect(element.textContent).toContain('Cargando…');
      expect(element.textContent).not.toContain('No hay tareas pendientes');
    });

    it('replaces the skeleton with the task list once data arrives', () => {
      const pending = new Subject<TareaResponse[]>();
      mockTareasApi.getTareas.mockReturnValue(pending);
      component['cargarDatos']();
      pending.next([makeTarea({ id: 't-1', titulo: 'Lavar los platos' })]);
      fixture.detectChanges();

      const element: HTMLElement = fixture.nativeElement;
      expect(element.querySelector('[data-skeleton="tareas"]')).toBeNull();
      expect(element.textContent).toContain('Lavar los platos');
    });

    it('keeps the empty state when loading ends with no tasks', () => {
      const element: HTMLElement = fixture.nativeElement;
      expect(element.querySelector('[data-skeleton="tareas"]')).toBeNull();
      expect(element.textContent).toContain('No hay tareas pendientes');
    });

    it('drops the skeleton and keeps the error banner when loading fails', () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      mockTareasApi.getTareas.mockReturnValue(throwError(() => new Error('boom')));
      component['cargarDatos']();
      fixture.detectChanges();

      const element: HTMLElement = fixture.nativeElement;
      expect(element.querySelector('[data-skeleton="tareas"]')).toBeNull();
      expect(element.textContent).toContain('No pudimos actualizar las tareas del hogar.');
      consoleError.mockRestore();
    });
  });

  describe('backend-driven progress', () => {
    it('renders an empty progress bar when the current-level threshold is reached', () => {
      mockTareasApi.getProgreso.mockReturnValue(of(progress({
        currentXp: 180,
        currentLevel: 3,
        currentLevelThresholdXp: 180,
        nextLevel: 4,
        nextThresholdXp: 260,
        xpToNextLevel: 80,
      })));

      component['cargarDatos']();
      fixture.detectChanges();

      expect(component['nivel']()).toBe(3);
      expect(component['xpNecesariaParaSiguienteNivel']()).toBe(80);
      expect(component['porcentajeXp']()).toBe(0);
      expect(fixture.nativeElement.querySelector('.xp-bar-inner').style.width).toBe('0%');
    });

    it('renders progress from the backend thresholds', () => {
      mockTareasApi.getProgreso.mockReturnValue(of(progress({
        currentXp: 220,
        currentLevel: 3,
        currentLevelThresholdXp: 180,
        nextLevel: 4,
        nextThresholdXp: 260,
        xpToNextLevel: 40,
      })));

      component['cargarDatos']();
      fixture.detectChanges();

      expect(component['xpNecesariaParaSiguienteNivel']()).toBe(80);
      expect(component['xpSiguienteNivelTotal']()).toBe(260);
      expect(component['xpRestanteParaSiguienteNivel']()).toBe(40);
      expect(component['porcentajeXp']()).toBe(50);
      expect(fixture.nativeElement.querySelector('.xp-bar-inner').style.width).toBe('50%');
    });

    it('stays below 100 percent immediately before the next threshold', () => {
      mockTareasApi.getProgreso.mockReturnValue(of(progress({
        currentXp: 259,
        currentLevel: 3,
        currentLevelThresholdXp: 180,
        nextLevel: 4,
        nextThresholdXp: 260,
        xpToNextLevel: 1,
      })));

      component['cargarDatos']();
      fixture.detectChanges();

      expect(component['xpNecesariaParaSiguienteNivel']()).toBe(80);
      expect(component['porcentajeXp']()).toBe(98.75);
      expect(component['xpRestanteParaSiguienteNivel']()).toBe(1);
      expect(fixture.nativeElement.querySelector('.xp-bar-inner').style.width).toBe('98.75%');
    });

    it('uses backend hasNextLevel to render max-level progress', () => {
      mockTareasApi.getProgreso.mockReturnValue(of(progress({
        currentXp: 500,
        currentLevel: 5,
        nextLevel: null,
        nextLevelNombre: null,
        nextThresholdXp: null,
        xpToNextLevel: 0,
        hasNextLevel: false,
      })));

      component['cargarDatos']();

      expect(component['nivel']()).toBe(5);
      expect(component['porcentajeXp']()).toBe(100);
      expect(component['xpNecesariaParaSiguienteNivel']()).toBe(0);
    });

    it('falls back to cumulative progress when an older backend omits the current-level threshold', () => {
      const legacyProgress = progress({ currentXp: 220, currentLevel: 3, nextLevel: 4, nextThresholdXp: 260, xpToNextLevel: 40 });
      delete legacyProgress.currentLevelThresholdXp;
      mockTareasApi.getProgreso.mockReturnValue(of(legacyProgress));

      component['cargarDatos']();

      expect(component['porcentajeXp']()).toBeCloseTo((220 / 260) * 100);
      expect(Number.isNaN(component['porcentajeXp']())).toBe(false);
    });

    it('keeps the bar valid when XP drops below the retained current-level threshold', () => {
      mockTareasApi.getProgreso.mockReturnValue(of(progress({
        currentXp: 100,
        currentLevel: 3,
        currentLevelThresholdXp: 180,
        nextLevel: 3,
        nextThresholdXp: 180,
        xpToNextLevel: 80,
      })));

      component['cargarDatos']();

      expect(component['xp']()).toBe(100);
      expect(component['xpSiguienteNivelTotal']()).toBe(180);
      expect(component['xpRestanteParaSiguienteNivel']()).toBe(80);
      expect(component['porcentajeXp']()).toBe(0);
      expect(Number.isNaN(component['porcentajeXp']())).toBe(false);
    });

    it('keeps level 0 as returned by backend while using local level-1 avatar asset', () => {
      mockTareasApi.getProgreso.mockReturnValue(of(progress({ currentLevel: 0, currentXp: 0, nextThresholdXp: 20, xpToNextLevel: 20 })));

      component['cargarDatos']();

      expect(component['nivel']()).toBe(0);
      expect(component['imagenNivel']()).toBe(1);
    });
  });

  describe('completarTarea completion flows and timers', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('shows granted XP only when backend returns xpOtorgado', () => {
      mockTareasApi.completarTarea.mockReturnValue(of(makeTarea({ id: 't-1', estado: 'completada', xpOtorgado: 30 })));
      mockTareasApi.getProgreso.mockReturnValue(of(progress({ currentXp: 150 })));

      component['completarTarea'](makeTarea({ id: 't-1', titulo: 'Test' }));

      expect(component['floatingXPs']()).toHaveLength(1);
      expect(component['floatingXPs']()[0].value).toBe('+30 XP');

      vi.advanceTimersByTime(1500);
      expect(component['floatingXPs']()).toHaveLength(0);
    });

    it('does not invent a fallback XP animation when backend omits xpOtorgado', () => {
      mockTareasApi.completarTarea.mockReturnValue(of(makeTarea({ id: 't-1', estado: 'completada', xpOtorgado: null })));
      mockTareasApi.getProgreso.mockReturnValue(of(progress({ currentXp: 150 })));

      component['completarTarea'](makeTarea({ id: 't-1', titulo: 'Test' }));

      expect(component['floatingXPs']()).toHaveLength(0);
    });

    it('handles task completion with level-up and celebration timers', () => {
      mockTareasApi.getProgreso.mockReturnValue(of(progress({ currentLevel: 2, currentXp: 120 })));
      component['cargarDatos']();
      expect(component['nivel']()).toBe(2);

      mockTareasApi.completarTarea.mockReturnValue(of(makeTarea({ id: 't-1', estado: 'completada', xpOtorgado: 80 })));
      mockTareasApi.getProgreso.mockReturnValue(of(progress({ currentXp: 200, currentLevel: 3 })));

      component['completarTarea'](makeTarea({ id: 't-1', titulo: 'Test' }));

      expect(component['nivel']()).toBe(2);
      expect(component['xp']()).toBe(120);
      expect(component['imagenNivel']()).toBe(2);
      expect(component['evolucionando']()).toBe(true);
      expect(component['mostrarCelebracionLevelUp']()).toBe(false);

      vi.advanceTimersByTime(2000);
      expect(component['evolucionando']()).toBe(false);
      expect(component['nivel']()).toBe(3);
      expect(component['xp']()).toBe(200);
      expect(component['imagenNivel']()).toBe(3);
      expect(component['nivelCelebrado']()).toBe(3);
      expect(component['mostrarCelebracionLevelUp']()).toBe(true);
    });
  });

  describe('DOM rendering of backend progress contract', () => {
    it('renders cumulative XP without duplicating it above the bar', () => {
      mockTareasApi.getProgreso.mockReturnValue(of(progress({
        currentXp: 220,
        currentLevel: 3,
        currentLevelThresholdXp: 180,
        nextLevel: 4,
        nextThresholdXp: 260,
        xpToNextLevel: 40,
      })));
      component['cargarDatos']();
      fixture.detectChanges();

      const element: HTMLElement = fixture.nativeElement;
      const progressText = element.querySelector('.xp-bar-text')?.textContent?.trim();
      const normalizedText = element.textContent?.replace(/\s+/g, ' ') ?? '';

      expect(element.querySelector('.xp-total-text')).toBeNull();
      expect(progressText).toBe('220 / 260 XP');
      expect(normalizedText).toContain('Faltan 40 XP para nivel 4');
    });

    it('does not render invented XP for completed tasks without xpOtorgado', () => {
      mockTareasApi.getTareas.mockReturnValue(of([
        makeTarea({
          id: 't-1',
          titulo: 'Completed task',
          estado: 'completada',
          fechaCompletado: '2026-07-05T10:00:00.000Z',
          xpOtorgado: null,
        }),
      ]));
      component['cargarDatos']();
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).not.toContain('+20 XP');
    });

    it('renders maximum level text when backend reports no next level', () => {
      mockTareasApi.getProgreso.mockReturnValue(of(progress({
        currentXp: 400,
        currentLevel: 5,
        nextLevel: null,
        nextLevelNombre: null,
        nextThresholdXp: null,
        xpToNextLevel: 0,
        hasNextLevel: false,
      })));
      component['cargarDatos']();
      fixture.detectChanges();

      const element: HTMLElement = fixture.nativeElement;
      const progressText = element.querySelector('.xp-bar-text')?.textContent?.trim();

      expect(progressText).toBe('Nivel Máximo Alcanzado');
    });
  });

  describe('delete task flows', () => {
    it('calls api.deleteTarea and removes the task from the lists when confirmed', () => {
      const tarea = makeTarea({ id: 'tarea-1' });
      mockTareasApi.deleteTarea.mockReturnValue(of(void 0));
      component['todasTareas'].set([tarea]);
      component['misTareas'].set([tarea]);
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      const event = new MouseEvent('click');

      component['eliminarTarea'](tarea, event);

      expect(mockTareasApi.deleteTarea).toHaveBeenCalledWith('tarea-1');
      expect(component['todasTareas']()).toEqual([]);
      expect(component['misTareas']()).toEqual([]);
    });

    it('does not call api.deleteTarea when the user cancels the confirmation', () => {
      const tarea = makeTarea({ id: 'tarea-1' });
      mockTareasApi.deleteTarea.mockReturnValue(of(void 0));
      component['todasTareas'].set([tarea]);
      component['misTareas'].set([tarea]);
      vi.spyOn(window, 'confirm').mockReturnValue(false);
      const event = new MouseEvent('click');

      component['eliminarTarea'](tarea, event);

      expect(mockTareasApi.deleteTarea).not.toHaveBeenCalled();
      expect(component['todasTareas']()).toEqual([tarea]);
      expect(component['misTareas']()).toEqual([tarea]);
    });
  });

  describe('error handling and timers', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('logs console.error and shows banner on completarTarea failure', () => {
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      mockTareasApi.completarTarea.mockReturnValue(throwError(() => new Error('API Error')));

      component['completarTarea'](makeTarea({ id: 't-1', titulo: 'Test' }));

      expect(errSpy).toHaveBeenCalled();
      expect(component['errorMsg']()).toBe('No pudimos registrar la tarea como completada.');

      vi.advanceTimersByTime(5000);
      expect(component['errorMsg']()).toBeNull();

      errSpy.mockRestore();
    });

    it('logs console.error on cargarDatos progress failure', () => {
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      mockTareasApi.getProgreso.mockReturnValue(throwError(() => new Error('API Error')));

      component['cargarDatos']();

      expect(errSpy).toHaveBeenCalled();
      expect(component['errorMsg']()).toBe('No pudimos cargar tu progreso y nivel.');

      errSpy.mockRestore();
    });

    it('clears all active timeouts when destroyed', () => {
      const spyClear = vi.spyOn(globalThis, 'clearTimeout');

      mockTareasApi.completarTarea.mockReturnValue(of(makeTarea({ id: 't-1', estado: 'completada', xpOtorgado: 30 })));
      mockTareasApi.getProgreso.mockReturnValue(of(progress({ currentXp: 150 })));
      component['completarTarea'](makeTarea({ id: 't-1', titulo: 'Test' }));

      component['showError']('Test error');

      expect(component['floatingXPTimers']).toHaveLength(1);
      expect(component['errorTimeoutId']).not.toBeNull();

      fixture.destroy();

      expect(spyClear).toHaveBeenCalled();
      expect(component['floatingXPTimers']).toHaveLength(0);

      spyClear.mockRestore();
    });
  });
});
