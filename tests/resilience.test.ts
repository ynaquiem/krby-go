 /**
 * @vitest-environment jsdom
*/
import { act } from 'react';
import * as React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  REQUEST_TIMEOUT_MS,
  SLOW_NETWORK_MS,
  fetchWithClientId,
  fetchWithSlowDetection,
} from '@/lib/apiClient';
import {
  SLUG_TO_CASE_STUDY,
  publishChallengeScore,
  resendChallengeScorePayload,
  toCaseStudyType,
  type QueuedChallengeScorePayload,
} from '@/lib/submitChallengeScore';
import { CHALLENGE_CATALOG } from '@/core/dsa/challengeGrader';
import { caseStudyEnum } from '@/server/validators';
import { NetworkStatusBanner } from '@/components/ui/NetworkStatusBanner';

// Lets React know that state updates inside act() are expected.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/* ---------- helpers ---------- */

type FetchFn = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

// A fake fetch that answers after delayMs (0 = immediately) and rejects when aborted.
const respond =
  (status = 200, body: unknown = {}, delayMs = 0): FetchFn =>
  (_input, init) =>
    new Promise<Response>((resolve, reject) => {
      const signal = init?.signal;
      const make = () =>
        new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });

      if (delayMs <= 0) {
        resolve(make());
        return;
      }

      const timer = setTimeout(() => resolve(make()), delayMs);
      const abort = () => {
        clearTimeout(timer);
        reject(signal?.reason ?? new DOMException('Aborted', 'AbortError'));
      };
      if (signal?.aborted) abort();
      else signal?.addEventListener('abort', abort, { once: true });
    });

let mockFetch: ReturnType<typeof vi.fn>;

const stops: Array<() => void> = [];
const listen = (name: string) => {
  const fn = vi.fn();
  window.addEventListener(name, fn);
  stops.push(() => window.removeEventListener(name, fn));
  return fn;
};
const detailOf = (fn: ReturnType<typeof vi.fn>, call = 0) =>
  (fn.mock.calls[call][0] as CustomEvent).detail;

const lastBody = () => JSON.parse((mockFetch.mock.calls.at(-1)![1] as RequestInit).body as string);

beforeEach(() => {
  vi.useFakeTimers();
  mockFetch = vi.fn();
  vi.stubGlobal('fetch', mockFetch);
});

afterEach(() => {
  stops.splice(0).forEach((stop) => stop());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/* ---------- fetchWithSlowDetection ---------- */

describe('TC-RESILIENCE: fetchWithSlowDetection', () => {
  it('uses 4,000 ms for slow detection and 12,000 ms for the timeout', () => {
    expect(SLOW_NETWORK_MS).toBe(4000);
    expect(REQUEST_TIMEOUT_MS).toBe(12000);
  });

  it('dispatches dsa:slow-network after 4,000 ms, not before', async () => {
    mockFetch.mockImplementation(respond(200, {}, 6000));
    const slow = listen('dsa:slow-network');
    const p = fetchWithSlowDetection('/api/x');

    await vi.advanceTimersByTimeAsync(3999);
    expect(slow).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(slow).toHaveBeenCalledTimes(1);
    expect(detailOf(slow)).toEqual({ url: '/api/x', elapsedMs: 4000 });

    await vi.advanceTimersByTimeAsync(2000);
    await p;
  });

  it('dispatches dsa:network-ok with slowFired=true after a slow success', async () => {
    mockFetch.mockImplementation(respond(200, {}, 6000));
    const ok = listen('dsa:network-ok');
    const p = fetchWithSlowDetection('/api/x');
    await vi.advanceTimersByTimeAsync(6000);
    const res = await p;
    expect(res.status).toBe(200);
    expect(ok).toHaveBeenCalledTimes(1);
    expect(detailOf(ok)).toEqual({ url: '/api/x', slowFired: true });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('a fast 200 response dispatches dsa:network-ok and never dsa:slow-network', async () => {
    mockFetch.mockImplementation(respond(200));
    const slow = listen('dsa:slow-network');
    const ok = listen('dsa:network-ok');
    await fetchWithSlowDetection('/api/fast');
    expect(ok).toHaveBeenCalledTimes(1);
    expect(detailOf(ok)).toEqual({ url: '/api/fast', slowFired: false });
    expect(slow).not.toHaveBeenCalled();
  });

  it('clears both timers after a response', async () => {
    mockFetch.mockImplementation(respond(200));
    await fetchWithSlowDetection('/api/x');
    expect(vi.getTimerCount()).toBe(0);
    const slow = listen('dsa:slow-network');
    await vi.advanceTimersByTimeAsync(20000);
    expect(slow).not.toHaveBeenCalled();
  });

  it('does not dispatch dsa:network-ok for a non-OK response, but still returns it', async () => {
    mockFetch.mockImplementation(respond(503, { error: 'down' }));
    const ok = listen('dsa:network-ok');
    const res = await fetchWithSlowDetection('/api/x');
    expect(res.status).toBe(503);
    expect(ok).not.toHaveBeenCalled();
  });

  it('throws a TimeoutError after 12,000 ms, not before', async () => {
    mockFetch.mockImplementation(respond(200, {}, 60_000));
    const slow = listen('dsa:slow-network');
    const ok = listen('dsa:network-ok');
    const p = fetchWithSlowDetection('/api/slow');
    const assertion = expect(p).rejects.toMatchObject({
      name: 'TimeoutError',
      message: 'Request timed out after 12000ms',
    });
    const state = { settled: false };
    p.then(
      () => (state.settled = true),
      () => (state.settled = true),
    );

    await vi.advanceTimersByTimeAsync(11999);
    expect(state.settled).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    await assertion;

    expect(slow).toHaveBeenCalledTimes(1); // the 4 s warning fired first
    expect(ok).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('rethrows ordinary network errors unchanged and cleans up', async () => {
    const boom = new TypeError('Failed to fetch');
    mockFetch.mockRejectedValue(boom);
    const ok = listen('dsa:network-ok');
    await expect(fetchWithSlowDetection('/api/x')).rejects.toBe(boom);
    expect(ok).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('passes an external abort through as AbortError (not a TimeoutError)', async () => {
    mockFetch.mockImplementation(respond(200, {}, 60_000));
    const external = new AbortController();
    const p = fetchWithSlowDetection('/api/x', { signal: external.signal });
    const assertion = expect(p).rejects.toMatchObject({ name: 'AbortError' });
    external.abort();
    await assertion;
    expect(vi.getTimerCount()).toBe(0);
  });

  it('an already-aborted external signal fails straight away', async () => {
    mockFetch.mockImplementation(respond(200, {}, 60_000));
    const external = new AbortController();
    external.abort();
    await expect(fetchWithSlowDetection('/api/x', { signal: external.signal })).rejects.toMatchObject({
      name: 'AbortError',
    });
  });

  it('sends its own abort signal to fetch and keeps the other options', async () => {
    mockFetch.mockImplementation(respond(200));
    await fetchWithSlowDetection('/api/x', { method: 'POST', body: 'hi' });
    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe('POST');
    expect(init.body).toBe('hi');
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('reports a URL object by its string form', async () => {
    mockFetch.mockImplementation(respond(200));
    const ok = listen('dsa:network-ok');
    await fetchWithSlowDetection(new URL('http://localhost/api/y'));
    expect(detailOf(ok).url).toBe('http://localhost/api/y');
  });
});

/* ---------- fetchWithClientId ---------- */

describe('TC-RESILIENCE: fetchWithClientId', () => {
  const sentHeaders = () => (mockFetch.mock.calls[0][1] as RequestInit).headers as Headers;

  beforeEach(() => {
    mockFetch.mockImplementation(respond(200));
  });

  it('adds a trimmed x-client-id header', async () => {
    await fetchWithClientId('/api/scores', '  abc-123  ');
    expect(sentHeaders().get('x-client-id')).toBe('abc-123');
  });

  it.each([undefined, '', '   '])('omits the header when clientId is %j', async (id) => {
    await fetchWithClientId('/api/scores', id);
    expect(sentHeaders().has('x-client-id')).toBe(false);
  });

  it('keeps existing headers and other options', async () => {
    await fetchWithClientId('/api/scores', 'abc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    expect(sentHeaders().get('content-type')).toBe('application/json');
    expect(sentHeaders().get('x-client-id')).toBe('abc');
    expect((mockFetch.mock.calls[0][1] as RequestInit).method).toBe('POST');
  });
});

/* ---------- submitChallengeScore ---------- */

describe('TC-RESILIENCE: toCaseStudyType', () => {
  it('maps every slug to its database value', () => {
    expect(toCaseStudyType('stack-parking')).toBe('STACK_PARKING');
    expect(toCaseStudyType('queue-parking')).toBe('QUEUE_PARKING');
    expect(toCaseStudyType('binary-tree')).toBe('BINARY_TREE');
    expect(toCaseStudyType('bst')).toBe('BST');
    expect(toCaseStudyType('hanoi')).toBe('TOWERS_OF_HANOI');
  });

  it('only produces values the server accepts', () => {
    Object.values(SLUG_TO_CASE_STUDY).forEach((value) => {
      expect(caseStudyEnum.options).toContain(value);
    });
  });

  it('covers the case study of every catalog challenge', () => {
    CHALLENGE_CATALOG.forEach((c) => expect(toCaseStudyType(c.caseStudy)).toBeDefined());
  });
});

describe('TC-RESILIENCE: publishChallengeScore', () => {
  const challenge = CHALLENGE_CATALOG.find((c) => c.id === 'hanoi-beginner-1')!;
  const profile = { clientId: '11111111-1111-4111-8111-111111111111', playerName: 'Ada' };

  describe('online', () => {
    it.each([
      [201, 'created'],
      [200, 'improved'],
      [200, 'kept_best'],
    ] as const)('HTTP %i with status "%s" is reported and not queued', async (httpStatus, status) => {
      mockFetch.mockImplementation(respond(httpStatus, { status }));
      const onQueue = vi.fn();
      const result = await publishChallengeScore({ profile, challenge, movesUsed: 7, durationSeconds: 40, onQueue });
      expect(result).toEqual({ status, queuedOffline: false });
      expect(onQueue).not.toHaveBeenCalled();
    });

    it('falls back to "created" when a 2xx body is not JSON', async () => {
      mockFetch.mockImplementation(respond(200, 'not json'));
      const result = await publishChallengeScore({ profile, challenge });
      expect(result).toEqual({ status: 'created', queuedOffline: false });
    });

    it('posts the right URL, method, headers and body', async () => {
      mockFetch.mockImplementation(respond(201, { status: 'created' }));
      await publishChallengeScore({ profile, challenge, movesUsed: 7, durationSeconds: 40 });
      const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('/api/challenge-scores');
      expect(init.method).toBe('POST');
      expect(new Headers(init.headers).get('content-type')).toBe('application/json');
      expect(lastBody()).toEqual({
        clientId: profile.clientId,
        playerName: 'Ada',
        challengeId: 'hanoi-beginner-1',
        challengeTitle: challenge.title,
        caseStudy: 'TOWERS_OF_HANOI',
        difficulty: 'Beginner',
        xpEarned: challenge.xpReward,
        movesUsed: 7,
        durationSeconds: 40,
      });
    });
  });

  describe('input cleanup', () => {
    beforeEach(() => {
      mockFetch.mockImplementation(respond(201, { status: 'created' }));
    });

    it('defaults the duration to 15 seconds', async () => {
      await publishChallengeScore({ profile, challenge });
      expect(lastBody().durationSeconds).toBe(15);
    });

    it.each([
      [12.6, 13],
      [-5, 0],
      [0, 0],
    ])('rounds and clamps duration %d to %d', async (input, expected) => {
      await publishChallengeScore({ profile, challenge, durationSeconds: input });
      expect(lastBody().durationSeconds).toBe(expected);
    });

    it.each([
      [7.4, 7],
      [-3, 0],
      [0, 0],
      [undefined, null],
      [null, null],
      [NaN, null],
      [Infinity, null],
    ])('turns movesUsed %s into %s', async (input, expected) => {
      await publishChallengeScore({ profile, challenge, movesUsed: input as number | null | undefined });
      expect(lastBody().movesUsed).toBe(expected);
    });
  });

  describe('offline queueing', () => {
    const expectedQueued: QueuedChallengeScorePayload = {
      clientId: profile.clientId,
      playerName: 'Ada',
      challengeId: 'hanoi-beginner-1',
      challengeTitle: challenge.title,
      caseStudy: 'hanoi',
      difficulty: 'Beginner',
      xpEarned: challenge.xpReward,
      movesUsed: 7,
      durationSeconds: 40,
    };

    it('queues the score and does not throw when the network fails', async () => {
      mockFetch.mockRejectedValue(new TypeError('Failed to fetch'));
      const onQueue = vi.fn();
      const result = await publishChallengeScore({ profile, challenge, movesUsed: 7, durationSeconds: 40, onQueue });
      expect(result).toEqual({ status: 'created', queuedOffline: true });
      expect(onQueue).toHaveBeenCalledTimes(1);
      expect(onQueue).toHaveBeenCalledWith(expectedQueued);
    });

    it('creates no unhandled rejections when offline', async () => {
      const unhandled = vi.fn();
      process.on('unhandledRejection', unhandled);
      try {
        mockFetch.mockRejectedValue(new TypeError('Failed to fetch'));
        await publishChallengeScore({ profile, challenge, movesUsed: 7, durationSeconds: 40 });
        await vi.advanceTimersByTimeAsync(0);
        await Promise.resolve();
        expect(unhandled).not.toHaveBeenCalled();
      } finally {
        process.off('unhandledRejection', unhandled);
      }
    });

    it('queues after a 12-second timeout', async () => {
      mockFetch.mockImplementation(respond(200, {}, 60_000));
      const onQueue = vi.fn();
      const p = publishChallengeScore({ profile, challenge, movesUsed: 7, durationSeconds: 40, onQueue });
      await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
      await expect(p).resolves.toEqual({ status: 'created', queuedOffline: true });
      expect(onQueue).toHaveBeenCalledWith(expectedQueued);
      expect(vi.getTimerCount()).toBe(0);
    });

    it.each([400, 500, 503])('queues when the server answers HTTP %i', async (status) => {
      mockFetch.mockImplementation(respond(status, { error: 'nope' }));
      const onQueue = vi.fn();
      const result = await publishChallengeScore({ profile, challenge, movesUsed: 7, durationSeconds: 40, onQueue });
      expect(result.queuedOffline).toBe(true);
      expect(onQueue).toHaveBeenCalledTimes(1);
    });

    it('works without an onQueue callback', async () => {
      mockFetch.mockRejectedValue(new TypeError('Failed to fetch'));
      await expect(publishChallengeScore({ profile, challenge })).resolves.toEqual({
        status: 'created',
        queuedOffline: true,
      });
    });
  });
});

describe('TC-RESILIENCE: resendChallengeScorePayload', () => {
  const payload: QueuedChallengeScorePayload = {
    clientId: '11111111-1111-4111-8111-111111111111',
    playerName: 'Ada',
    challengeId: 'bst-beginner-1',
    challengeTitle: 'Sorted Inorder Proof',
    caseStudy: 'bst',
    difficulty: 'Beginner',
    xpEarned: 50,
    movesUsed: null,
    durationSeconds: 20,
  };

  it('returns the server result when the resend works', async () => {
    mockFetch.mockImplementation(respond(200, { status: 'improved' }));
    await expect(resendChallengeScorePayload(payload)).resolves.toEqual({
      status: 'improved',
      queuedOffline: false,
    });
    expect(lastBody().caseStudy).toBe('BST');
    expect(lastBody().movesUsed).toBeNull();
  });

  it('returns null (so the score stays queued) on a network error or bad status', async () => {
    mockFetch.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(resendChallengeScorePayload(payload)).resolves.toBeNull();
    mockFetch.mockImplementation(respond(503));
    await expect(resendChallengeScorePayload(payload)).resolves.toBeNull();
  });

  it('returns null after a timeout', async () => {
    mockFetch.mockImplementation(respond(200, {}, 60_000));
    const p = resendChallengeScorePayload(payload);
    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
    await expect(p).resolves.toBeNull();
  });
});

/* ---------- NetworkStatusBanner ---------- */

describe('TC-RESILIENCE: NetworkStatusBanner', () => {
  let container: HTMLDivElement;
  let root: Root | null = null;
  let online = true;

  const text = () => container.textContent ?? '';
  const fireWindow = (name: string, detail?: unknown) =>
    act(() => {
      window.dispatchEvent(new CustomEvent(name, { detail }));
    });
  const setOnline = (value: boolean) => {
    online = value;
    act(() => {
      window.dispatchEvent(new Event(value ? 'online' : 'offline'));
    });
  };
  const tick = (ms: number) =>
    act(() => {
      vi.advanceTimersByTime(ms);
    });
  const render = () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => {
      root!.render(React.createElement(NetworkStatusBanner));
    });
  };

  beforeEach(() => {
    online = true;
    Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => online });
  });

  afterEach(() => {
    if (root) act(() => root!.unmount());
    root = null;
    container?.remove();
    delete (window.navigator as unknown as { onLine?: boolean }).onLine;
  });

  describe('offline / online', () => {
    it('renders nothing while online and quiet', () => {
      render();
      expect(container.innerHTML).toBe('');
    });

    it('shows the offline message when the page starts offline', () => {
      online = false;
      render();
      expect(text()).toContain('You are offline');
      expect(text()).toContain('sync automatically');
      expect(container.querySelector('[role="status"]')).not.toBeNull();
    });

    it('updates the text when the browser fires "offline"', () => {
      render();
      setOnline(false);
      expect(text()).toContain('You are offline');
    });

    it('shows "Back online" when the browser fires "online", then hides it after 3 seconds', () => {
      render();
      setOnline(false);
      setOnline(true);
      expect(text()).toBe('Back online! Connection restored.');
      tick(2999);
      expect(text()).toContain('Back online');
      tick(1);
      expect(container.innerHTML).toBe('');
    });

    it('can go offline and back online repeatedly', () => {
      render();
      setOnline(false);
      setOnline(true);
      setOnline(false);
      expect(text()).toContain('You are offline');
      setOnline(true);
      expect(text()).toContain('Back online');
    });
  });

  describe('slow connection', () => {
    it('shows the slow notice on dsa:slow-network', () => {
      render();
      fireWindow('dsa:slow-network');
      expect(text()).toContain('Slow connection detected');
    });

    it('hides the notice when dsa:network-ok arrives', () => {
      render();
      fireWindow('dsa:slow-network');
      fireWindow('dsa:network-ok');
      expect(container.innerHTML).toBe('');
    });

    it('hides the notice by itself after 15 seconds', () => {
      render();
      fireWindow('dsa:slow-network');
      tick(14999);
      expect(text()).toContain('Slow connection detected');
      tick(1);
      expect(container.innerHTML).toBe('');
    });

    it('can be dismissed with the close button and comes back on the next slow event', () => {
      render();
      fireWindow('dsa:slow-network');
      const button = container.querySelector<HTMLButtonElement>('button[aria-label="Dismiss connection notice"]');
      expect(button).not.toBeNull();
      act(() => button!.click());
      expect(container.innerHTML).toBe('');
      fireWindow('dsa:slow-network');
      expect(text()).toContain('Slow connection detected');
    });

    it('the offline message wins over the slow notice', () => {
      render();
      setOnline(false);
      fireWindow('dsa:slow-network');
      expect(text()).toContain('You are offline');
      expect(text()).not.toContain('Slow connection');
    });
  });

  describe('queue flushed', () => {
    it.each([
      [3, 'Back online! Synced 3 queued scores.'],
      [1, 'Back online! Synced 1 queued score.'],
      [0, 'Back online! Connection restored.'],
    ])('count %i shows "%s"', (count, expected) => {
      render();
      fireWindow('dsa:queue-flushed', { count });
      expect(text()).toBe(expected);
    });

    it('falls back to "Connection restored" when the event has no count', () => {
      render();
      fireWindow('dsa:queue-flushed');
      expect(text()).toBe('Back online! Connection restored.');
    });

    it('shows the synced count after reconnecting, then hides after 3 seconds', () => {
      render();
      setOnline(false);
      setOnline(true);
      fireWindow('dsa:queue-flushed', { count: 2 });
      expect(text()).toBe('Back online! Synced 2 queued scores.');
      tick(3000);
      expect(container.innerHTML).toBe('');
    });

    it('forgets the count after hiding, so the next message is generic', () => {
      render();
      fireWindow('dsa:queue-flushed', { count: 4 });
      tick(3000);
      setOnline(false);
      setOnline(true);
      expect(text()).toBe('Back online! Connection restored.');
    });
  });

  describe('listeners', () => {
    it('removes its window listeners on unmount', () => {
      const add = vi.spyOn(window, 'addEventListener');
      const remove = vi.spyOn(window, 'removeEventListener');
      render();
      const added = add.mock.calls.filter(([type]) => String(type).startsWith('dsa:'));
      expect(added.map(([type]) => type).sort()).toEqual([
        'dsa:network-ok',
        'dsa:queue-flushed',
        'dsa:slow-network',
      ]);

      act(() => root!.unmount());
      root = null;
      added.forEach(([type, handler]) => {
        expect(remove).toHaveBeenCalledWith(type, handler);
      });
    });

    it('ignores events after unmount', () => {
      render();
      act(() => root!.unmount());
      root = null;
      expect(() => {
        fireWindow('dsa:slow-network');
        setOnline(false);
      }).not.toThrow();
    });
  });

  describe('with real requests', () => {
    it('shows the slow notice when a request passes 4 s, and clears it when the response arrives', async () => {
      render();
      mockFetch.mockImplementation(respond(200, {}, 6000));
      let p!: Promise<Response>;

      await act(async () => {
        p = fetchWithSlowDetection('/api/x');
        await vi.advanceTimersByTimeAsync(SLOW_NETWORK_MS);
      });
      expect(text()).toContain('Slow connection detected');

      await act(async () => {
        await vi.advanceTimersByTimeAsync(2000);
        await p;
      });
      expect(container.innerHTML).toBe('');
    });
  });
});
