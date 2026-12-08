import { signal } from '@angular/core';

/** How long a login/register request may stay pending before we tell the user the server is waking. */
export const SERVER_WAKING_DELAY_MS = 3_000;

/**
 * Exposes `visible` as true only while a request is still pending after `delayMs`.
 * Call `start()` when the request is sent and `stop()` when it ends (success or error).
 */
export class SlowRequestNotice {
  private readonly _visible = signal(false);
  readonly visible = this._visible.asReadonly();
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly delayMs: number = SERVER_WAKING_DELAY_MS) {}

  start(): void {
    this.stop();
    this.timer = setTimeout(() => this._visible.set(true), this.delayMs);
  }

  stop(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this._visible.set(false);
  }
}
