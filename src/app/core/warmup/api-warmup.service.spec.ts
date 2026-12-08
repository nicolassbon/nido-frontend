import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { ApiWarmupService } from './api-warmup.service';

describe('ApiWarmupService', () => {
  const healthUrl = new URL('/health', environment.apiBaseUrl).toString();
  let fetchMock: ReturnType<typeof vi.fn>;

  const create = (): ApiWarmupService => TestBed.inject(ApiWarmupService);

  beforeEach(() => {
    sessionStorage.clear();
    vi.useFakeTimers();
    fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it('pings /health at the API origin root (not under /api), after the load has settled', async () => {
    create().wakeAfterLoad();

    // Nothing runs synchronously: the landing load is not delayed.
    expect(fetchMock).not.toHaveBeenCalled();

    await vi.runAllTimersAsync();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(healthUrl);
    expect(healthUrl).not.toContain('/api');
    expect(new URL(healthUrl).pathname).toBe('/health');
    expect(fetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });

  it('waits for the window load event when the document is still loading', async () => {
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');

    create().wakeAfterLoad();
    await vi.runAllTimersAsync();
    expect(fetchMock).not.toHaveBeenCalled();

    window.dispatchEvent(new Event('load'));
    await vi.runAllTimersAsync();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('pings only once per browser session, even across service instances (second visit)', async () => {
    create().wakeAfterLoad();
    create().wakeAfterLoad();
    await vi.runAllTimersAsync();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Second landing visit in the same session: brand new service instance.
    TestBed.resetTestingModule();
    create().wakeAfterLoad();
    await vi.runAllTimersAsync();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('pings again in a new browser session (empty sessionStorage)', async () => {
    create().wakeAfterLoad();
    await vi.runAllTimersAsync();

    sessionStorage.clear();
    TestBed.resetTestingModule();
    create().wakeAfterLoad();
    await vi.runAllTimersAsync();

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('swallows network failures silently: no throw, no console error', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    expect(() => create().wakeAfterLoad()).not.toThrow();
    await vi.runAllTimersAsync();
    await Promise.resolve();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(consoleError).not.toHaveBeenCalled();
    expect(consoleWarn).not.toHaveBeenCalled();
  });

  it('swallows a synchronous fetch failure silently', async () => {
    fetchMock.mockImplementation(() => {
      throw new Error('boom');
    });
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => create().wakeAfterLoad()).not.toThrow();
    await expect(vi.runAllTimersAsync()).resolves.not.toThrow();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('does not change anything observable on an HTTP error status', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 503 });
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    create().wakeAfterLoad();
    await vi.runAllTimersAsync();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('still pings when sessionStorage is unavailable', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });

    expect(() => create().wakeAfterLoad()).not.toThrow();
    await vi.runAllTimersAsync();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not write the session marker before the load event fires', async () => {
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');

    create().wakeAfterLoad();
    await vi.runAllTimersAsync();

    expect(sessionStorage.length).toBe(0);
    expect(fetchMock).not.toHaveBeenCalled();

    window.dispatchEvent(new Event('load'));
    await vi.runAllTimersAsync();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sessionStorage.length).toBe(1);
  });

  it('does not write the session marker before the idle callback runs', async () => {
    let idleCallback: (() => void) | undefined;
    vi.stubGlobal('requestIdleCallback', vi.fn((callback: () => void) => {
      idleCallback = callback;
      return 1;
    }));

    create().wakeAfterLoad();

    expect(sessionStorage.length).toBe(0);
    expect(fetchMock).not.toHaveBeenCalled();

    idleCallback?.();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sessionStorage.length).toBe(1);
  });

  it('registers one idle callback and sends exactly one ping, even when called twice', async () => {
    const callbacks: Array<() => void> = [];
    const requestIdleCallback = vi.fn((callback: () => void) => callbacks.push(callback));
    vi.stubGlobal('requestIdleCallback', requestIdleCallback);

    const service = create();
    service.wakeAfterLoad();
    service.wakeAfterLoad();

    expect(requestIdleCallback).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();

    callbacks.forEach((callback) => callback());
    await vi.runAllTimersAsync();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('keeps one ping in flight per page even when sessionStorage is unavailable', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });

    const service = create();
    service.wakeAfterLoad();
    await vi.runAllTimersAsync();
    service.wakeAfterLoad();
    await vi.runAllTimersAsync();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not write the marker when fetch throws synchronously, so a later visit pings again', async () => {
    fetchMock.mockImplementationOnce(() => {
      throw new Error('boom');
    });
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    create().wakeAfterLoad();
    await vi.runAllTimersAsync();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sessionStorage.length).toBe(0);

    // Later landing visit: brand new service instance.
    TestBed.resetTestingModule();
    create().wakeAfterLoad();
    await vi.runAllTimersAsync();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sessionStorage.length).toBe(1);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('retries on the same instance after a synchronous failure, then stays at one ping', async () => {
    fetchMock.mockImplementationOnce(() => {
      throw new Error('boom');
    });

    const service = create();
    service.wakeAfterLoad();
    await vi.runAllTimersAsync();
    service.wakeAfterLoad();
    await vi.runAllTimersAsync();
    service.wakeAfterLoad();
    await vi.runAllTimersAsync();

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('pings without a signal when AbortSignal.timeout is not available', async () => {
    vi.stubGlobal('AbortSignal', {});
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    create().wakeAfterLoad();
    await vi.runAllTimersAsync();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(healthUrl);
    expect(fetchMock.mock.calls[0][1]).not.toHaveProperty('signal');
    expect(sessionStorage.length).toBe(1);
    expect(consoleError).not.toHaveBeenCalled();
  });
});
