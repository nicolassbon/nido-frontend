import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { appConfig } from '../../../app.config';
import { HogaresApiService } from '../../household/hogares-api.service';
import { RecipesApiService } from '../../recipes/recipes/services/recipes-api.service';
import { TareasApiService } from '../../tareas/services/tareas-api.service';
import { PlanificadorSemanaDto, PlanificadorService } from '../planificador.service';
import { Planificador } from './planificador';

describe('Planificador', () => {
  let semana$: Subject<PlanificadorSemanaDto>;
  let getSemana: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    semana$ = new Subject<PlanificadorSemanaDto>();
    getSemana = vi.fn(() => semana$);

    await TestBed.configureTestingModule({
      imports: [Planificador],
      providers: [
        ...appConfig.providers,
        { provide: PlanificadorService, useValue: { getSemana } },
        { provide: RecipesApiService, useValue: { getAll: () => of([]) } },
        { provide: HogaresApiService, useValue: { getMiembros: () => of([]) } },
        { provide: TareasApiService, useValue: { getTareas: () => of([]) } },
      ],
    }).compileComponents();
  });

  it('shows the accessible skeleton instead of bare text while the week loads', () => {
    const fixture = TestBed.createComponent(Planificador);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('[data-skeleton="planificador"] [aria-busy="true"]')).not.toBeNull();
    expect(el.textContent).toContain('Cargando…');
    expect(el.textContent).not.toContain('Cargando planificador...');
    expect(el.querySelector('[data-tour="planner-calendar"]')).toBeNull();
  });

  it('replaces the skeleton with the weekly board once data arrives', () => {
    const fixture = TestBed.createComponent(Planificador);
    fixture.detectChanges();

    semana$.next({ id: 's1', fechaInicio: '2026-12-07', items: [] });
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('[data-skeleton="planificador"]')).toBeNull();
    expect(el.querySelector('[data-tour="planner-calendar"]')).not.toBeNull();
  });

  it('keeps the error message and drops the skeleton when loading fails', () => {
    getSemana.mockReturnValue(throwError(() => new Error('boom')));
    const fixture = TestBed.createComponent(Planificador);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('[data-skeleton="planificador"]')).toBeNull();
    expect(el.textContent).toContain('No se pudo cargar el planificador.');
  });
});
