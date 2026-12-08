import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  OnboardingApiService,
  TutorialUsuarioState,
} from '../../features/onboarding/onboarding-api.service';
import { ContextualTutorialService } from './contextual-tutorial.service';

@Component({ template: '' })
class DummyPage {}

const PENDING_STATE: TutorialUsuarioState = {
  id: 't-1',
  usuarioId: 'u-1',
  homeCompletado: false,
  alacenaCompletado: false,
  recetasCompletado: false,
  listaComprasCompletado: false,
  electrodomesticosCompletado: false,
  finanzasCompletado: false,
  planificadorCompletado: false,
  tareasCompletado: false,
  notificacionesCompletado: false,
  perfilCompletado: false,
  configuracionCompletado: false,
};

describe('ContextualTutorialService route changes', () => {
  let slowGuard: Promise<boolean>;
  let releaseGuard: (allow: boolean) => void;
  let service: ContextualTutorialService;
  let router: Router;

  const api = {
    getTutorialState: vi.fn(),
    completeTutorial: vi.fn(),
  };

  const popover = () => document.querySelector('.driver-popover');

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    api.getTutorialState.mockReset().mockReturnValue(of(PENDING_STATE));
    api.completeTutorial.mockReset().mockReturnValue(of({ ...PENDING_STATE, homeCompletado: true }));

    slowGuard = new Promise<boolean>((resolve) => (releaseGuard = resolve));
    document.body.innerHTML = '<div data-tour="home-main-actions">Acciones</div>';

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'inicio', component: DummyPage },
          { path: 'tareas', component: DummyPage },
          { path: 'lenta', component: DummyPage, canActivate: [() => slowGuard] },
        ]),
        { provide: OnboardingApiService, useValue: api },
      ],
    });

    router = TestBed.inject(Router);
    service = TestBed.inject(ContextualTutorialService);
    await router.navigateByUrl('/inicio');
  });

  afterEach(() => {
    TestBed.inject(ContextualTutorialService)['activeDriver']()?.destroy();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  async function openHomeTour(): Promise<void> {
    service.handleRoute('/inicio');
    await vi.advanceTimersByTimeAsync(450);
    expect(popover()).not.toBeNull();
    expect(service.isRunning()).toBe(true);
  }

  it('closes the open tour popover when navigation starts, without completing the tour', async () => {
    await openHomeTour();

    await router.navigateByUrl('/tareas');

    expect(popover()).toBeNull();
    expect(service.isRunning()).toBe(false);
    expect(document.documentElement.classList.contains('nido-tutorial-scroll-locked')).toBe(false);
    expect(api.completeTutorial).not.toHaveBeenCalled();
  });

  it('keeps the tour open when navigating to the current URL (no navigation starts)', async () => {
    await openHomeTour();

    await router.navigateByUrl('/inicio');

    expect(popover()).not.toBeNull();
    expect(service.isRunning()).toBe(true);
  });

  it('offers the unfinished tour again when the user comes back to its route', async () => {
    await openHomeTour();
    await router.navigateByUrl('/tareas');
    expect(popover()).toBeNull();

    await router.navigateByUrl('/inicio');
    service.handleRoute('/inicio');
    await vi.advanceTimersByTimeAsync(450);

    expect(popover()).not.toBeNull();
    expect(api.completeTutorial).not.toHaveBeenCalled();
  });

  it('still marks the tour completed when the user dismisses it with the close button', async () => {
    await openHomeTour();

    (document.querySelector('.driver-popover-close-btn') as HTMLElement).click();

    expect(api.completeTutorial).toHaveBeenCalledTimes(1);
    expect(api.completeTutorial).toHaveBeenCalledWith('home');
    expect(popover()).toBeNull();
    expect(service.isRunning()).toBe(false);
  });

  it('does not auto-open a tour while a navigation away from its route is in flight', async () => {
    service.handleRoute('/inicio');
    const navigation = router.navigateByUrl('/lenta');
    await vi.advanceTimersByTimeAsync(450);

    expect(popover()).toBeNull();
    expect(service.isRunning()).toBe(false);

    releaseGuard(false);
    await navigation;
  });
});
