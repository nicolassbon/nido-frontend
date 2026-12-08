import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { appConfig } from '../../../app.config';
import { InsightsPanel } from './insights-panel';
import { InsightsApiService, InsightsHogarResponse } from './insights-api.service';

const insights: InsightsHogarResponse = {
  comprarPronto: [],
  porVencer: [],
  desperdicios: [],
  envasesZombies: [],
  clasificacion: { esenciales: [], recurrentes: [], ocasionales: [], caprichosos: [] },
  patrones: { diaQueMasCocinan: null, cocinadasEnDiaTop: 0, ingredientesTop: [], recetasTop: [] },
  resumen: {
    totalProductosAlacena: 0,
    productosPorVencerSemana: 0,
    consumosUltimos30Dias: 7,
    tasaDesperdicioPorc: 0,
    tasaDesperdicioMesAnteriorPorc: 0,
    frecuenciaCompraHogarDias: 0,
    productosEsenciales: 0,
  },
};

describe('InsightsPanel', () => {
  let insights$: Subject<InsightsHogarResponse>;

  beforeEach(async () => {
    insights$ = new Subject<InsightsHogarResponse>();
    await TestBed.configureTestingModule({
      imports: [InsightsPanel],
      providers: [...appConfig.providers, { provide: InsightsApiService, useValue: { getForHogar: () => insights$ } }],
    }).compileComponents();
  });

  it('shows the shared accessible skeleton while loading, then the content', () => {
    const fixture = TestBed.createComponent(InsightsPanel);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('app-skeleton[aria-busy="true"]')).not.toBeNull();
    expect(el.textContent).toContain('Cargando…');
    expect(el.textContent).not.toContain('Recomendaciones inteligentes');

    insights$.next(insights);
    fixture.detectChanges();

    expect(el.querySelector('app-skeleton')).toBeNull();
    expect(el.textContent).toContain('Recomendaciones inteligentes');
  });

  it('keeps the error state when loading fails', () => {
    const fixture = TestBed.createComponent(InsightsPanel);
    fixture.detectChanges();

    insights$.error(new Error('boom'));
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('app-skeleton')).toBeNull();
    expect(el.textContent).toContain('No pudimos cargar las recomendaciones inteligentes.');
  });
});
