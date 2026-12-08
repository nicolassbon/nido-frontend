import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { vi } from 'vitest';
import { ProductService } from '../../../core/servicios/agregar-producto.service';
import { FinanzasApiService } from '../../finanzas/finanzas-api.service';
import { ApiRecetaListItem, RecipesApiService } from '../../recipes/recipes/services/recipes-api.service';
import { TareasApiService } from '../../tareas/services/tareas-api.service';
import { DashboardApiService } from './dashboard-api.service';

const makeListItem = (
  id: string,
  nombre: string,
  stock: boolean[],
  overrides: Partial<ApiRecetaListItem> = {},
): ApiRecetaListItem => ({
  id,
  nombre,
  tiempoCoccionMin: 20,
  dificultad: 'Fácil',
  imagenUrl: null,
  calorias: 200,
  proteinas: null,
  carbohidratos: null,
  grasas: null,
  ingredientes: stock.map((enStock, i) => ({ nombre: `Ing ${i}`, productoNombre: null, enStock })),
  ...overrides,
});

describe('DashboardApiService', () => {
  const getAll = vi.fn<RecipesApiService['getAll']>();

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: ProductService, useValue: { getProductManual: () => of([]) } },
        { provide: RecipesApiService, useValue: { getAll } },
        { provide: FinanzasApiService, useValue: { getPresupuesto: () => of({ monto: null, gastoActual: 0, restante: null, anio: 2026, mes: 12 }) } },
        { provide: TareasApiService, useValue: { getTareas: () => of([]) } },
      ],
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('resume recetas del listado sin campos de detalle (sin pasos, porciones ni datos de ingrediente)', async () => {
    getAll.mockReturnValue(of([
      makeListItem('r1', 'Zapallo', [true, false], { guardada: true, vecesCocinada: 2, imagenUrl: '/img/z.jpg' }),
      makeListItem('r2', 'Arroz', [true, true]),
      makeListItem('r3', 'Pasta', []),
    ]));

    const { recetas } = await firstValueFrom(TestBed.inject(DashboardApiService).getSummary());

    expect(recetas.recetasSugeridas).toBe(3);
    expect(recetas.recetasGuardadas).toBe(1);
    expect(recetas.recetasCocinadas).toBe(1);
    expect(recetas.destacadas).toEqual([
      { id: 'r2', nombre: 'Arroz', imagenUrl: null, disponibilidadPorcentaje: 100 },
      { id: 'r1', nombre: 'Zapallo', imagenUrl: '/img/z.jpg', disponibilidadPorcentaje: 50 },
      { id: 'r3', nombre: 'Pasta', imagenUrl: null, disponibilidadPorcentaje: 0 },
    ]);
  });
});
