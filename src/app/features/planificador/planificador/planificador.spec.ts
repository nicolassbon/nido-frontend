import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { appConfig } from '../../../app.config';
import { HogaresApiService } from '../../household/hogares-api.service';
import { ApiRecetaListItem, RecipesApiService } from '../../recipes/recipes/services/recipes-api.service';
import { TareasApiService } from '../../tareas/services/tareas-api.service';
import { PlanificadorSemanaDto, PlanificadorService } from '../planificador.service';
import { Planificador } from './planificador';

describe('Planificador', () => {
  let semana$: Subject<PlanificadorSemanaDto>;
  let getSemana: ReturnType<typeof vi.fn>;
  let getAllRecetas: ReturnType<typeof vi.fn<RecipesApiService['getAll']>>;

  beforeEach(async () => {
    semana$ = new Subject<PlanificadorSemanaDto>();
    getSemana = vi.fn(() => semana$);
    getAllRecetas = vi.fn<RecipesApiService['getAll']>(() => of([]));

    await TestBed.configureTestingModule({
      imports: [Planificador],
      providers: [
        ...appConfig.providers,
        { provide: PlanificadorService, useValue: { getSemana } },
        { provide: RecipesApiService, useValue: { getAll: getAllRecetas } },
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

  it('usa la receta del listado sin campos de detalle para filtrar, seleccionar y resolver la imagen', () => {
    const slim: ApiRecetaListItem = {
      id: 'r1',
      nombre: 'Arroz con leche',
      tiempoCoccionMin: 30,
      dificultad: 'Fácil',
      imagenUrl: '/uploads/arroz.jpg',
      calorias: 200,
      proteinas: null,
      carbohidratos: null,
      grasas: null,
      ingredientes: [{ nombre: 'Arroz', productoNombre: 'Arroz', enStock: true }],
    };
    getAllRecetas.mockReturnValue(of([slim]));
    const fixture = TestBed.createComponent(Planificador);
    const component = fixture.componentInstance as unknown as {
      recetas(): ApiRecetaListItem[];
      recetasFiltradas(): ApiRecetaListItem[];
      selectedRecipe(): ApiRecetaListItem | null;
      recipeQuery: { set(value: string): void };
      openModal(fecha: string, tipo: 'almuerzo'): void;
      selectRecipe(receta: ApiRecetaListItem): void;
      recipeImage(receta: ApiRecetaListItem): string | null;
    };
    fixture.detectChanges();

    expect(component.recetas()).toEqual([slim]);

    component.recipeQuery.set('arroz');
    expect(component.recetasFiltradas()).toEqual([slim]);

    component.openModal('2026-12-07', 'almuerzo');
    component.selectRecipe(slim);
    expect(component.selectedRecipe()).toEqual(slim);
    expect(component.recipeImage(slim)).toMatch(/\/uploads\/arroz\.jpg$/);
  });
});
