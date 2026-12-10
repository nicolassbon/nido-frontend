import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { appConfig } from '../../../app.config';
import { AuthService } from '../../../core/auth/auth.service';
import { ProductService } from '../../../core/servicios/agregar-producto.service';
import { ListaComprasService } from '../../lista-compras/lista-compras.service';
import { Electrodomestico, ElectrodomesticosService } from '../../electrodomesticos/services/electrodomesticos.service';
import { RecipeDetail } from './recipe-detail';
import { ApiReceta, RecipesApiService } from '../recipes/services/recipes-api.service';
import { RecipeResenasComponent } from '../recipe-resenas/recipe-resenas';

describe('RecipeDetail', () => {
  let component: RecipeDetail;
  let fixture: ComponentFixture<RecipeDetail>;
  let router: Pick<Router, 'navigate'>;
  let listaService: Pick<ListaComprasService, 'addGroupToLista'>;

  beforeEach(async () => {
    router = {
      navigate: vi.fn().mockResolvedValue(true),
    };

    listaService = {
      addGroupToLista: vi.fn().mockReturnValue(of([])),
    };

    await TestBed.configureTestingModule({
      imports: [RecipeDetail],
      providers: [
        ...appConfig.providers,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({})) } },
        { provide: Router, useValue: router },
        {
          provide: RecipesApiService,
          useValue: {
            getById: vi.fn(),
            cocinar: vi.fn(),
            save: vi.fn(),
            unsave: vi.fn(),
          },
        },
        { provide: AuthService, useValue: { getHogarId: () => null } },
        { provide: ProductService, useValue: { getProductManual: () => of([]) } },
        { provide: ListaComprasService, useValue: listaService },
        { provide: ElectrodomesticosService, useValue: { getAll: () => of([]) } },
      ],
    })
      .overrideComponent(RecipeDetail, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(RecipeDetail);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('usa la cantidad convertida para lista al agregar faltantes', () => {
    setRecipe({
      nombre: 'Limonada',
      ingredientes: [
        {
          id: 'ing-1',
          productoId: 'prod-1',
          nombre: 'Agua',
          productoNombre: 'Agua',
          cantidad: 2,
          unidad: 'taza',
          cantidadCompraEstandar: 1,
          unidadCompraEstandar: 'lt',
          cantidadListaCompras: 480,
          unidadListaCompras: 'ml',
          enStock: false,
          alergenos: [],
        },
      ],
    });

    (component as any).agregarFaltantesALista();

    expect(listaService.addGroupToLista).toHaveBeenCalledWith('Limonada', [
      {
        nombre: 'Agua',
        cantidad: 480,
        unidad: 'ml',
      },
    ]);
    expect(router.navigate).toHaveBeenCalledWith(['/lista-compras']);
  });

  it('omite la cantidad y unidad cuando no hay compra estandar y la unidad original es de cocina (e.g. pizca)', () => {
    setRecipe({
      nombre: 'Salsa',
      ingredientes: [
        {
          id: 'ing-2',
          productoId: null,
          nombre: 'Pimienta',
          productoNombre: null,
          cantidad: 1,
          unidad: 'pizca',
          cantidadCompraEstandar: null,
          unidadCompraEstandar: null,
          cantidadListaCompras: null,
          unidadListaCompras: null,
          enStock: false,
          alergenos: [],
        },
      ],
    });

    (component as any).agregarFaltantesALista();

    expect(listaService.addGroupToLista).toHaveBeenCalledWith('Salsa', [
      {
        nombre: 'Pimienta',
        cantidad: null,
        unidad: null,
      },
    ]);
  });

  it('mantiene la unidad original cuando no hay compra estandar y la unidad es de compra (e.g. kg)', () => {
    setRecipe({
      nombre: 'Guiso',
      ingredientes: [
        {
          id: 'ing-3',
          productoId: null,
          nombre: 'Carne picada',
          productoNombre: null,
          cantidad: 0.5,
          unidad: 'kg',
          cantidadCompraEstandar: null,
          unidadCompraEstandar: null,
          enStock: false,
          alergenos: [],
        },
      ],
    });

    (component as any).agregarFaltantesALista();

    expect(listaService.addGroupToLista).toHaveBeenCalledWith('Guiso', [
      {
        nombre: 'Carne',
        cantidad: 0.5,
        unidad: 'kg',
      },
    ]);
  });

  it('limpia instrucciones de preparacion del nombre del ingrediente', () => {
    setRecipe({
      nombre: 'Ensalada',
      ingredientes: [
        {
          id: 'ing-4',
          productoId: null,
          nombre: 'Zucchini cortado en trozos chicos',
          productoNombre: null,
          cantidad: 2,
          unidad: 'unidad',
          cantidadCompraEstandar: null,
          unidadCompraEstandar: null,
          enStock: false,
          alergenos: [],
        },
      ],
    });

    (component as any).agregarFaltantesALista();

    expect(listaService.addGroupToLista).toHaveBeenCalledWith('Ensalada', [
      {
        nombre: 'Zucchini',
        cantidad: 2,
        unidad: 'unidad',
      },
    ]);
  });

  it('limpia frases como fresca para decorar y molida en orden del primer match', () => {
    setRecipe({
      nombre: 'Cena',
      ingredientes: [
        {
          id: 'ing-5',
          productoId: null,
          nombre: 'Albahaca fresca para decorar',
          productoNombre: null,
          cantidad: 1,
          unidad: 'unidad',
          cantidadCompraEstandar: null,
          unidadCompraEstandar: null,
          enStock: false,
          alergenos: [],
        },
        {
          id: 'ing-6',
          productoId: null,
          nombre: 'Pimienta de Jamaica molida',
          productoNombre: null,
          cantidad: 1,
          unidad: 'unidad',
          cantidadCompraEstandar: null,
          unidadCompraEstandar: null,
          enStock: false,
          alergenos: [],
        }
      ],
    });

    (component as any).agregarFaltantesALista();

    expect(listaService.addGroupToLista).toHaveBeenCalledWith('Cena', [
      {
        nombre: 'Albahaca',
        cantidad: 1,
        unidad: 'unidad',
      },
      {
        nombre: 'Pimienta de Jamaica',
        cantidad: 1,
        unidad: 'unidad',
      }
    ]);
  });

  it('omite la cantidad cuando no hay unidad y la cantidad es fraccionaria (e.g. 0.5 almendras crudas)', () => {
    setRecipe({
      nombre: 'Postre',
      ingredientes: [
        {
          id: 'ing-7',
          productoId: null,
          nombre: 'Almendras crudas',
          productoNombre: null,
          cantidad: 0.5,
          unidad: null,
          cantidadCompraEstandar: null,
          unidadCompraEstandar: null,
          enStock: false,
          alergenos: [],
        },
      ],
    });

    (component as any).agregarFaltantesALista();

    expect(listaService.addGroupToLista).toHaveBeenCalledWith('Postre', [
      {
        nombre: 'Almendras crudas',
        cantidad: null,
        unidad: null,
      },
    ]);
  });

  it('mantiene la cantidad cuando no hay unidad pero es un valor entero (e.g. 2 limones)', () => {
    setRecipe({
      nombre: 'Bebida',
      ingredientes: [
        {
          id: 'ing-8',
          productoId: null,
          nombre: 'Limón',
          productoNombre: null,
          cantidad: 2,
          unidad: null,
          cantidadCompraEstandar: null,
          unidadCompraEstandar: null,
          enStock: false,
          alergenos: [],
        },
      ],
    });

    (component as any).agregarFaltantesALista();

    expect(listaService.addGroupToLista).toHaveBeenCalledWith('Bebida', [
      {
        nombre: 'Limón',
        cantidad: 2,
        unidad: null,
      },
    ]);
  });

  function setRecipe(partial: Pick<ApiReceta, 'nombre' | 'ingredientes'>): void {
    (component as any).pantryNames.set([]);
    (component as any).recipe.set({
      id: 'receta-1',
      nombre: partial.nombre,
      descripcion: null,
      tiempoCoccionMin: null,
      dificultad: null,
      porciones: null,
      fuenteId: null,
      imagenUrl: null,
      calorias: null,
      proteinas: null,
      carbohidratos: null,
      grasas: null,
      ingredientes: partial.ingredientes,
      pasos: [],
      electrodomesticos: [],
      guardada: false,
    } as ApiReceta);
  }
});

describe('RecipeDetail template and appliance availability', () => {
  async function createRenderedDetail(options: {
    recipe: ApiReceta;
    appliances: Electrodomestico[];
  }) {
    const router: Pick<Router, 'navigate'> = {
      navigate: vi.fn().mockResolvedValue(true),
    };

    await TestBed.configureTestingModule({
      imports: [RecipeDetail],
      providers: [
        ...appConfig.providers,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: options.recipe.id })) } },
        { provide: Router, useValue: router },
        {
          provide: RecipesApiService,
          useValue: {
            getById: vi.fn().mockReturnValue(of(options.recipe)),
            getResenas: vi.fn().mockReturnValue(of({ items: [], promedio: 0, total: 0, miResena: null })),
            getNotas: vi.fn().mockReturnValue(of({ items: [] })),
            cocinar: vi.fn(),
            save: vi.fn(),
            unsave: vi.fn(),
          },
        },
        { provide: AuthService, useValue: { getHogarId: () => 'hogar-1' } },
        { provide: ProductService, useValue: { getProductManual: () => of([]) } },
        { provide: ListaComprasService, useValue: { addGroupToLista: vi.fn().mockReturnValue(of([])) } },
        { provide: ElectrodomesticosService, useValue: { getAll: () => of(options.appliances) } },
      ],
    })
      .overrideComponent(RecipeResenasComponent, {
        set: { template: '' },
      })
      .compileComponents();

    const fixture = TestBed.createComponent(RecipeDetail);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    return { fixture, component: fixture.componentInstance, router };
  }

  it('muestra "Volver a recetas" en el boton volver y navega a /recetas', async () => {
    const { fixture, router } = await createRenderedDetail({
      recipe: buildRecipe(),
      appliances: [],
    });

    const backButton = fixture.nativeElement.querySelector('.back-button') as HTMLButtonElement | null;
    expect(backButton).not.toBeNull();
    expect(backButton!.textContent?.trim()).toBe('Volver a recetas');

    backButton!.click();
    expect(router.navigate).toHaveBeenCalledWith(['/recetas']);
  });

  it('marca Horno/Cocina como Falta cuando el hogar solo tiene Licuadora y Microondas', async () => {
    const { fixture } = await createRenderedDetail({
      recipe: buildRecipe({
        electrodomesticos: [{ id: 'e1', tipoRequerido: 'Horno/Cocina' }],
      }),
      appliances: [
        { id: 'a1', hogarId: 'hogar-1', nombre: 'Licuadora', tipo: 'Cocina', estado: 'activo', imagenUrl: null, marca: null },
        { id: 'a2', hogarId: 'hogar-1', nombre: 'Microondas', tipo: 'Cocina', estado: 'activo', imagenUrl: null, marca: null },
      ],
    });

    const status = fixture.nativeElement.querySelector('.appliance-status') as HTMLElement | null;
    expect(status).not.toBeNull();
    expect(status!.textContent?.trim()).toBe('Falta');
    expect(status!.classList.contains('appliance-status--missing')).toBe(true);
  });

  it('marca Horno/Cocina como Disponible cuando el hogar posee ese electrodomestico', async () => {
    const { fixture } = await createRenderedDetail({
      recipe: buildRecipe({
        electrodomesticos: [{ id: 'e1', tipoRequerido: 'Horno/Cocina' }],
      }),
      appliances: [
        { id: 'a1', hogarId: 'hogar-1', nombre: 'Licuadora', tipo: 'Cocina', estado: 'activo', imagenUrl: null, marca: null },
        { id: 'a2', hogarId: 'hogar-1', nombre: 'Horno/Cocina', tipo: 'Cocina', estado: 'activo', imagenUrl: null, marca: null },
      ],
    });

    const status = fixture.nativeElement.querySelector('.appliance-status') as HTMLElement | null;
    expect(status).not.toBeNull();
    expect(status!.textContent?.trim()).toBe('Disponible');
    expect(status!.classList.contains('appliance-status--missing')).toBe(false);
  });

  it('mantiene Disponible para Licuadora y Microondas cuando el hogar los posee', async () => {
    const { fixture } = await createRenderedDetail({
      recipe: buildRecipe({
        electrodomesticos: [
          { id: 'e1', tipoRequerido: 'Licuadora' },
          { id: 'e2', tipoRequerido: 'Microondas' },
        ],
      }),
      appliances: [
        { id: 'a1', hogarId: 'hogar-1', nombre: 'Licuadora', tipo: 'Cocina', estado: 'activo', imagenUrl: null, marca: null },
        { id: 'a2', hogarId: 'hogar-1', nombre: 'Microondas', tipo: 'Cocina', estado: 'activo', imagenUrl: null, marca: null },
      ],
    });

    const statuses = Array.from(fixture.nativeElement.querySelectorAll('.appliance-status')) as HTMLElement[];
    expect(statuses.map(el => el.textContent?.trim())).toEqual(['Disponible', 'Disponible']);
  });
});

function buildRecipe(overrides: Partial<ApiReceta> = {}): ApiReceta {
  return {
    id: 'receta-1',
    nombre: 'Receta demo',
    descripcion: null,
    tiempoCoccionMin: 20,
    dificultad: 'facil',
    porciones: 2,
    fuenteId: 'manual',
    imagenUrl: null,
    calorias: null,
    proteinas: null,
    carbohidratos: null,
    grasas: null,
    ingredientes: [],
    pasos: [],
    electrodomesticos: [],
    guardada: false,
    ...overrides,
  };
}
