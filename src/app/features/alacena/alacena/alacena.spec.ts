import { TestBed } from '@angular/core/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { appConfig } from '../../../app.config';
import { Alacena } from './alacena';
import { AlacenaApiService } from '../alacena-api.service';

describe('Alacena', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Alacena],
      providers: [...appConfig.providers, provideHttpClientTesting()],
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(Alacena);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should show quantity badge for a single unit product', () => {
    const fixture = TestBed.createComponent(Alacena);
    const component = fixture.componentInstance;

    const badge = component['quantityBadge']({
      id: 'stock-1',
      name: 'Leche',
      image: '',
      location: 'Alacena',
      expiryDate: '',
      quantity: 1,
      unit: 'unidad',
      packagesCount: 1,
    });

    expect(badge).toBe('x1');
  });

  it('should show quantity badge for uppercase unit values', () => {
    const fixture = TestBed.createComponent(Alacena);
    const component = fixture.componentInstance;

    const badge = component['quantityBadge']({
      id: 'stock-1',
      name: 'Huevos',
      image: '',
      location: 'Alacena',
      expiryDate: '',
      quantity: 1,
      unit: 'Unidad',
      packagesCount: 1,
    });

    expect(badge).toBe('x1');
  });

  it('should show quantity badge for plural unit values', () => {
    const fixture = TestBed.createComponent(Alacena);
    const component = fixture.componentInstance;

    const badge = component['quantityBadge']({
      id: 'stock-1',
      name: 'Manzanas',
      image: '',
      location: 'Alacena',
      expiryDate: '',
      quantity: 2,
      unit: 'unidades',
      packagesCount: 1,
    });

    expect(badge).toBe('x2');
  });

  it('should keep measured unit badges readable', () => {
    const fixture = TestBed.createComponent(Alacena);
    const component = fixture.componentInstance;

    const badge = component['quantityBadge']({
      id: 'stock-1',
      name: 'Harina',
      image: '',
      location: 'Alacena',
      expiryDate: '',
      quantity: 1.5,
      unit: 'kg',
      packagesCount: 1,
    });

    expect(badge).toBe('1.5kg');
  });

  it('should show measured quantity detail on the stock card', () => {
    const fixture = TestBed.createComponent(Alacena);
    const component = fixture.componentInstance;

    const detail = component['quantityDetail']({
      id: 'stock-1',
      name: 'Sal',
      image: '',
      location: 'Alacena',
      expiryDate: '',
      quantity: 500,
      unit: 'gramos',
      packagesCount: 1,
    });

    expect(detail).toBe('500 g');
  });

  it('should normalize search query and match accent-containing product names', () => {
    const fixture = TestBed.createComponent(Alacena);
    const component = fixture.componentInstance as any;

    component.products.set([
      { id: '1', name: 'Café de Colombia', location: 'Alacena', expiryDate: '', quantity: 1, unit: 'unidad' },
      { id: '2', name: 'Yerba Mate', location: 'Alacena', expiryDate: '', quantity: 1, unit: 'unidad' }
    ]);

    component.searchQuery.set('cafe');
    let filtered = component.filteredProducts();
    expect(filtered.length).toBe(1);
    expect(filtered[0].name).toBe('Café de Colombia');

    component.searchQuery.set('CAFÉ');
    filtered = component.filteredProducts();
    expect(filtered.length).toBe(1);
    expect(filtered[0].name).toBe('Café de Colombia');
  });

  it('should sort filtered products alphabetically by name', () => {
    const fixture = TestBed.createComponent(Alacena);
    const component = fixture.componentInstance as any;

    component.products.set([
      { id: '3', name: 'Yerba', location: 'Alacena', expiryDate: '', quantity: 1, unit: 'unidad' },
      { id: '1', name: 'aceite', location: 'Alacena', expiryDate: '', quantity: 1, unit: 'unidad' },
      { id: '2', name: 'Arroz', location: 'Alacena', expiryDate: '', quantity: 1, unit: 'unidad' }
    ]);

    expect(component.filteredProducts().map((p: any) => p.name)).toEqual(['aceite', 'Arroz', 'Yerba']);

    component.searchQuery.set('a');

    expect(component.filteredProducts().map((p: any) => p.name)).toEqual(['aceite', 'Arroz', 'Yerba']);
  });

  it('should filter products by next to expire status', () => {
    const fixture = TestBed.createComponent(Alacena);
    const component = fixture.componentInstance as any;

    const today = new Date();
    const expirySoon = new Date(today);
    expirySoon.setDate(today.getDate() + 3);
    const expiryLate = new Date(today);
    expiryLate.setDate(today.getDate() + 20);

    component.products.set([
      { id: '1', name: 'Leche', location: 'Heladera', expiryDate: expirySoon.toISOString().split('T')[0], quantity: 1, unit: 'unidad' },
      { id: '2', name: 'Arroz', location: 'Alacena', expiryDate: expiryLate.toISOString().split('T')[0], quantity: 1, unit: 'unidad' }
    ]);

    component.diasAlerta.set(7);
    component.onlyExpiring.set(true);

    let filtered = component.filteredProducts();
    expect(filtered.length).toBe(1);
    expect(filtered[0].name).toBe('Leche');
  });

  it('should filter products by expired status, expiring status, and both combined', () => {
    const fixture = TestBed.createComponent(Alacena);
    const component = fixture.componentInstance as any;

    const today = new Date();
    const expiryExpired = new Date(today);
    expiryExpired.setDate(today.getDate() - 3);
    
    const expirySoon = new Date(today);
    expirySoon.setDate(today.getDate() + 3);
    
    const expiryLate = new Date(today);
    expiryLate.setDate(today.getDate() + 20);

    component.products.set([
      { id: '1', name: 'Yogur Vencido', location: 'Heladera', expiryDate: expiryExpired.toISOString().split('T')[0], quantity: 1, unit: 'unidad' },
      { id: '2', name: 'Leche Nueva', location: 'Heladera', expiryDate: expirySoon.toISOString().split('T')[0], quantity: 1, unit: 'unidad' },
      { id: '3', name: 'Arroz Largo', location: 'Alacena', expiryDate: expiryLate.toISOString().split('T')[0], quantity: 1, unit: 'unidad' }
    ]);

    component.diasAlerta.set(7);

    // 1. Only Expired filter active
    component.onlyExpiring.set(false);
    component.onlyExpired.set(true);
    let filtered = component.filteredProducts();
    expect(filtered.length).toBe(1);
    expect(filtered[0].name).toBe('Yogur Vencido');

    // 2. Only Expiring filter active
    component.onlyExpiring.set(true);
    component.onlyExpired.set(false);
    filtered = component.filteredProducts();
    expect(filtered.length).toBe(1);
    expect(filtered[0].name).toBe('Leche Nueva');

    // 3. Both active (Expired and Expiring)
    component.onlyExpiring.set(true);
    component.onlyExpired.set(true);
    filtered = component.filteredProducts();
    expect(filtered.length).toBe(2);
    const names = filtered.map((p: any) => p.name);
    expect(names).toContain('Yogur Vencido');
    expect(names).toContain('Leche Nueva');
    expect(names).not.toContain('Arroz Largo');

    // 4. Neither active
    component.onlyExpiring.set(false);
    component.onlyExpired.set(false);
    filtered = component.filteredProducts();
    expect(filtered.length).toBe(3);
  });

  it('should correctly classify products into expiringSoonProducts and expiredProducts', () => {
    const fixture = TestBed.createComponent(Alacena);
    const component = fixture.componentInstance as any;

    const today = new Date();
    const expiryExpired = new Date(today);
    expiryExpired.setDate(today.getDate() - 2);
    const expirySoon = new Date(today);
    expirySoon.setDate(today.getDate() + 4);
    const expiryLate = new Date(today);
    expiryLate.setDate(today.getDate() + 15);

    component.products.set([
      { id: '1', name: 'Vencido', location: 'Heladera', expiryDate: expiryExpired.toISOString().split('T')[0], quantity: 1, unit: 'unidad' },
      { id: '2', name: 'Próximo', location: 'Heladera', expiryDate: expirySoon.toISOString().split('T')[0], quantity: 1, unit: 'unidad' },
      { id: '3', name: 'Lejano', location: 'Alacena', expiryDate: expiryLate.toISOString().split('T')[0], quantity: 1, unit: 'unidad' }
    ]);

    component.diasAlerta.set(7);

    const expiringSoon = component.expiringSoonProducts();
    expect(expiringSoon.length).toBe(1);
    expect(expiringSoon[0].name).toBe('Próximo');

    const expired = component.expiredProducts();
    expect(expired.length).toBe(1);
    expect(expired[0].name).toBe('Vencido');

    expect(component.hasAnyWarning()).toBe(true);

    expect(component.getExpiryLabel(-2)).toBe('Vencido hace 2 días');
    expect(component.getExpiryLabel(-1)).toBe('Vencido hace 1 día');
  });

  it('should delete an expired product with vencido motive after confirmation', () => {
    const fixture = TestBed.createComponent(Alacena);
    const component = fixture.componentInstance as any;
    const alacenaApi = TestBed.inject(AlacenaApiService);
    const deleteSpy = vi.spyOn(alacenaApi, 'deleteStock').mockReturnValue(of(void 0));
    const event = new MouseEvent('click');
    const preventSpy = vi.spyOn(event, 'preventDefault');
    const stopSpy = vi.spyOn(event, 'stopPropagation');

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const pad = (n: number) => n.toString().padStart(2, '0');
    const expiredStr = `${yesterday.getFullYear()}-${pad(yesterday.getMonth() + 1)}-${pad(yesterday.getDate())}`;

    component.products.set([
      { id: 'expired-1', name: 'Yogur', image: '', location: 'Heladera', expiryDate: expiredStr, quantity: 1, unit: 'unidad' },
      { id: 'ok-1', name: 'Arroz', image: '', location: 'Alacena', expiryDate: '', quantity: 1, unit: 'unidad' },
    ]);

    component.requestDeleteExpired(event, component.products()[0]);
    component.confirmDeleteProduct();

    expect(preventSpy).toHaveBeenCalled();
    expect(stopSpy).toHaveBeenCalled();
    expect(deleteSpy).toHaveBeenCalledWith('expired-1', 'vencido');
    expect(component.products().map((product: any) => product.id)).toEqual(['ok-1']);
  });

  it('should render history filters with initial labels on first switch', () => {
    const fixture = TestBed.createComponent(Alacena);
    const component = fixture.componentInstance as any;
    const alacenaApi = TestBed.inject(AlacenaApiService);
    vi.spyOn(alacenaApi, 'getMovimientos').mockReturnValue(of([]));

    component.switchView('historial');
    fixture.detectChanges();

    const selects = fixture.nativeElement.querySelectorAll('select') as NodeListOf<HTMLSelectElement>;

    expect(selects.length).toBe(2);
    expect(selects[0].value).toBe('todos');
    expect(selects[0].selectedOptions[0].textContent?.trim()).toBe('Todos');
    expect(selects[1].value).toBe('30');
    expect(selects[1].selectedOptions[0].textContent?.trim()).toBe('30 días');
    expect(fixture.nativeElement.textContent).toContain('Todavía no hay movimientos.');
  });

  describe('card image', () => {
    const photo = 'https://storage.example/nido-media/products/p1.webp';
    const category = 'https://storage.example/nido-media/categorias/lacteos.svg';
    const product = (image: string, icono?: string) => ({
      id: 'stock-1', name: 'Dulce de Leche', image, icono,
      location: 'Alacena' as const, expiryDate: '', quantity: 1, unit: 'unidad', packagesCount: 1,
    });

    it('prefers the product photo over the category image', () => {
      const component = TestBed.createComponent(Alacena).componentInstance;
      expect(component['cardImage'](product(photo, category))).toBe(photo);
    });

    it('uses the category image when the product has no photo', () => {
      const component = TestBed.createComponent(Alacena).componentInstance;
      expect(component['cardImage'](product('', category))).toBe(category);
    });

    it('falls back to the category image, then to the name placeholder, when images fail to load', () => {
      const component = TestBed.createComponent(Alacena).componentInstance;
      const p = product(photo, category);

      component['markImageBroken'](photo);
      expect(component['cardImage'](p)).toBe(category);

      component['markImageBroken'](category);
      expect(component['cardImage'](p)).toBe('');
    });

    it('renders the name placeholder instead of an external placeholder image when every image fails', () => {
      const fixture = TestBed.createComponent(Alacena);
      const component = fixture.componentInstance;
      component['products'].set([product(photo, category)]);
      component['markImageBroken'](photo);
      component['markImageBroken'](category);
      fixture.detectChanges();

      const card = fixture.nativeElement.querySelector('a[href="/alacena/stock-1"]') as HTMLElement;
      expect(card.querySelector('img')).toBeNull();
      expect(card.textContent).toContain('Dulce de Leche');
    });
  });
  describe('loading skeleton', () => {
    it('shows the accessible skeleton instead of the empty state while the stock loads', () => {
      const fixture = TestBed.createComponent(Alacena);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      expect(el.querySelector('[data-skeleton="alacena"] [aria-busy="true"]')).not.toBeNull();
      expect(el.textContent).toContain('Cargando…');
      expect(el.textContent).not.toContain('Tu alacena está vacía.');
    });

    it('replaces the skeleton with the products once they arrive', () => {
      const fixture = TestBed.createComponent(Alacena);
      fixture.detectChanges();
      const component = fixture.componentInstance;

      component['products'].set([{
        id: 'stock-1', name: 'Dulce de Leche', image: '', location: 'Alacena', expiryDate: '',
        quantity: 1, unit: 'unidad', packagesCount: 1,
      }]);
      component['isLoadingProducts'].set(false);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      expect(el.querySelector('[data-skeleton="alacena"]')).toBeNull();
      expect(el.textContent).toContain('Dulce de Leche');
    });

    it('keeps the empty state once loading ends with no products', () => {
      const fixture = TestBed.createComponent(Alacena);
      fixture.detectChanges();

      fixture.componentInstance['isLoadingProducts'].set(false);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      expect(el.querySelector('[data-skeleton="alacena"]')).toBeNull();
      expect(el.textContent).toContain('Tu alacena está vacía.');
    });
  });
});
