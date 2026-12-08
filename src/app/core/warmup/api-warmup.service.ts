import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

const SESSION_KEY = 'nido.apiWarmup';
const HEALTH_PATH = '/health';
const IDLE_TIMEOUT_MS = 5_000;
// Render Free takes about a minute to wake; give up quietly after that.
const REQUEST_TIMEOUT_MS = 90_000;

/**
 * Fire-and-forget wake-up of the API (Render Free sleeps, Neon scales to zero).
 * Pings GET /health at the API origin root once per browser session, never
 * blocks the page, and ignores every failure.
 */
@Injectable({ providedIn: 'root' })
export class ApiWarmupService {
  wakeAfterLoad(): void {
    if (!this.claimSession()) {
      return;
    }

    this.whenLoaded(() => this.whenIdle(() => this.ping()));
  }

  /** Returns true the first time per browser session; storage failures never block the ping. */
  private claimSession(): boolean {
    try {
      if (sessionStorage.getItem(SESSION_KEY)) {
        return false;
      }
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // sessionStorage unavailable: still ping, just without the once-per-session guard.
    }
    return true;
  }

  private whenLoaded(callback: () => void): void {
    if (document.readyState === 'complete') {
      callback();
      return;
    }
    window.addEventListener('load', callback, { once: true });
  }

  private whenIdle(callback: () => void): void {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(callback, { timeout: IDLE_TIMEOUT_MS });
      return;
    }
    setTimeout(callback, 0);
  }

  private ping(): void {
    try {
      // The API origin is derived from apiBaseUrl; /health is not under /api.
      const url = new URL(HEALTH_PATH, environment.apiBaseUrl).toString();
      // Plain fetch (not HttpClient) so auth interceptors never run; no-cors keeps
      // the call opaque and free of CORS console noise. The response is irrelevant.
      fetch(url, {
        mode: 'no-cors',
        cache: 'no-store',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      }).catch(() => undefined);
    } catch {
      // Ignored on purpose.
    }
  }
}
