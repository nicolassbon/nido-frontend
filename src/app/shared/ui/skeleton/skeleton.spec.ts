import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Skeleton } from './skeleton';

describe('Skeleton', () => {
  let fixture: ComponentFixture<Skeleton>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Skeleton] }).compileComponents();
    fixture = TestBed.createComponent(Skeleton);
    fixture.detectChanges();
  });

  const host = (): HTMLElement => fixture.nativeElement;
  const bars = (): HTMLElement[] => Array.from(host().querySelectorAll('.skeleton-bar'));

  it('announces a busy status with a screen-reader-only "Cargando…" label', () => {
    expect(host().getAttribute('role')).toBe('status');
    expect(host().getAttribute('aria-busy')).toBe('true');
    expect(host().getAttribute('aria-hidden')).toBeNull();
    const label = host().querySelector('.sr-only');
    expect(label?.textContent?.trim()).toBe('Cargando…');
  });

  it('renders one decorative bar by default, hidden from assistive tech', () => {
    expect(bars()).toHaveLength(1);
    expect(bars()[0].getAttribute('aria-hidden')).toBe('true');
    expect(bars()[0].style.height).toBe('1rem');
    expect(bars()[0].style.width).toBe('100%');
  });

  it('renders the requested number of lines with the given size', () => {
    fixture.componentRef.setInput('lines', 3);
    fixture.componentRef.setInput('height', '2rem');
    fixture.componentRef.setInput('width', '50%');
    fixture.detectChanges();

    expect(bars()).toHaveLength(3);
    expect(bars().every(bar => bar.style.height === '2rem' && bar.style.width === '50%')).toBe(true);
  });

  it('renders a circle when shape is circle', () => {
    fixture.componentRef.setInput('shape', 'circle');
    fixture.detectChanges();

    expect(bars()[0].classList.contains('skeleton-bar--circle')).toBe(true);
  });

  it('supports a custom label', () => {
    fixture.componentRef.setInput('label', 'Cargando recetas…');
    fixture.detectChanges();

    expect(host().querySelector('.sr-only')?.textContent?.trim()).toBe('Cargando recetas…');
  });

  it('is purely decorative (no status, no label) when the label is empty', () => {
    fixture.componentRef.setInput('label', '');
    fixture.detectChanges();

    expect(host().getAttribute('role')).toBeNull();
    expect(host().getAttribute('aria-busy')).toBeNull();
    expect(host().getAttribute('aria-hidden')).toBe('true');
    expect(host().querySelector('.sr-only')).toBeNull();
  });
});
