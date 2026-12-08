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

    expect(consoleError).not.toHaveBeenCalled();
  });

  it('does not change anything observable on an HTTP error status', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 503 });
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    create().wakeAfterLoad();
    await vi.runAllTimersAsync();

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
});
