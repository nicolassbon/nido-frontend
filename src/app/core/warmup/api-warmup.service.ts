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
  /** True from the moment a ping is scheduled until it fails synchronously; guards double calls in one page. */
  private scheduled = false;

  wakeAfterLoad(): void {
    if (this.scheduled || this.alreadyPinged()) {
      return;
    }

    this.scheduled = true;
    this.whenLoaded(() => this.whenIdle(() => this.ping()));
  }

  /** True when this browser session already dispatched the ping; storage failures never block it. */
  private alreadyPinged(): boolean {
    try {
      return sessionStorage.getItem(SESSION_KEY) !== null;
    } catch {
      return false;
    }
  }

  /** Called only once fetch has been dispatched, so a failed attempt is retried on a later visit. */
  private markPinged(): void {
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // sessionStorage unavailable: just no once-per-session guard across visits.
    }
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
      const init: RequestInit = { mode: 'no-cors', cache: 'no-store' };
      // AbortSignal.timeout is missing in older browsers; ping without a deadline there.
      if (typeof AbortSignal.timeout === 'function') {
        init.signal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
      }
      fetch(url, init).catch(() => undefined);
      this.markPinged();
    } catch {
      // Ignored on purpose; nothing was dispatched, so allow a later visit to retry.
      this.scheduled = false;
    }
  }
}
