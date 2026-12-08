import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { expect, vi } from 'vitest';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  History,
  ImageOff,
  Lightbulb,
  ListCollapse,
  Loader,
  LUCIDE_ICONS,
  LucideIconProvider,
  Pencil,
  Plus,
  Search,
  SearchX,
  Send,
  ShoppingBasket,
  ShoppingCart,
  Trash2,
  Wheat,
  X,
} from 'lucide-angular';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/auth/auth.service';
import { CatalogoService } from '../../core/servicios/catalogo.service';
import { PaywallService } from '../../core/servicios/paywall';
import { AlacenaApiService } from '../alacena/alacena-api.service';
import { ListaCompras } from './lista-compras';
import { ListaComprasService } from './lista-compras.service';

describe('ListaCompras carga inicial (API real con HttpTestingController)', () => {
  const baseUrl = `${environment.apiBaseUrl}/listas-compra`;
  const historialUrl = `${baseUrl}/historial`;
  const sugerenciasUrl = `${environment.apiBaseUrl}/lista-compras/sugerencias`;
  let http: HttpTestingController;
  let consoleError: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    TestBed.configureTestingModule({
      imports: [ListaCompras],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: CatalogoService,
          useValue: { getUnidadesMedida: () => of([]), getCategorias: () => of([]) },
        },
        { provide: AlacenaApiService, useValue: { createStock: vi.fn(() => of({})) } },
        { provide: Router, useValue: { getCurrentNavigation: () => null, navigate: vi.fn() } },
        { provide: AuthService, useValue: { isPremium: vi.fn(() => true) } },
        { provide: PaywallService, useValue: { open: vi.fn(), close: vi.fn(), isOpen: signal(false) } },
        {
          provide: LUCIDE_ICONS,
          multi: true,
          useValue: new LucideIconProvider({
            AlertCircle, Check, ChevronDown, ChevronRight, Eye, History, ImageOff, Lightbulb, ListCollapse,
            Loader, Pencil, Plus, Search, SearchX, Send, ShoppingBasket, ShoppingCart, Trash2, Wheat, X,
          }),
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    consoleError.mockRestore();
    TestBed.resetTestingModule();
  });

  it('entrar a la pagina pide listas, historial y sugerencias una sola vez cada una', () => {
    const fixture = TestBed.createComponent(ListaCompras);
    fixture.detectChanges();

    http.expectOne(baseUrl).flush([]);
    http.expectOne(historialUrl).flush([]);
    http.expectOne(sugerenciasUrl).flush([]);
    http.verify();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('mantiene el skeleton hasta que llegan las listas y luego muestra el estado final', () => {
    const fixture = TestBed.createComponent(ListaCompras);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('[data-skeleton="lista-compras"]')).not.toBeNull();

    http.expectOne(baseUrl).flush([
      { id: 'lista-1', nombre: 'Compra semanal', createdAt: '2026-06-19T10:00:00', updatedAt: null, items: [] },
    ]);
    http.expectOne(historialUrl).flush([]);
    http.expectOne(sugerenciasUrl).flush([]);
    fixture.detectChanges();

    expect(el.querySelector('[data-skeleton="lista-compras"]')).toBeNull();
    expect(el.textContent).toContain('Compra semanal');
  });

  it('si el servicio ya cargo antes, entrar a la pagina refresca cada recurso una sola vez', () => {
    TestBed.inject(ListaComprasService);
    http.expectOne(baseUrl).flush([]);
    http.expectOne(historialUrl).flush([]);
    http.expectOne(sugerenciasUrl).flush([]);

    const fixture = TestBed.createComponent(ListaCompras);
    fixture.detectChanges();

    http.expectOne(baseUrl).flush([]);
    http.expectOne(historialUrl).flush([]);
    http.expectOne(sugerenciasUrl).flush([]);
    http.verify();
  });

  it('despues de una accion del usuario sigue refrescando las listas', () => {
    const fixture = TestBed.createComponent(ListaCompras);
    fixture.detectChanges();
    http.expectOne(baseUrl).flush([]);
    http.expectOne(historialUrl).flush([]);
    http.expectOne(sugerenciasUrl).flush([]);

    const component = fixture.componentInstance as unknown as {
      listName: string;
      saveList(): void;
      listas: Array<{ id: string; recetaNombre: string }>;
    };
    component.listName = 'Nueva';
    component.saveList();

    const post = http.expectOne(request => request.method === 'POST' && request.url === baseUrl);
    post.flush({ id: 'lista-2', nombre: 'Nueva', createdAt: '2026-06-19T10:00:00', updatedAt: null, items: [] });
    http.expectOne(request => request.method === 'GET' && request.url === baseUrl).flush([
      { id: 'lista-2', nombre: 'Nueva', createdAt: '2026-06-19T10:00:00', updatedAt: null, items: [] },
    ]);

    expect(component.listas.map(l => l.recetaNombre)).toEqual(['Nueva']);
    http.verify();
  });
});
