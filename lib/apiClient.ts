export const SLOW_NETWORK_MS = 4000;
export const REQUEST_TIMEOUT_MS = 12000;

export async function fetchWithSlowDetection(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const controller = new AbortController();
  const externalSignal = init?.signal;

  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason);
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
  let slowFired = false;

  const slowTimer = setTimeout(() => {
    slowFired = true;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('dsa:slow-network', {
          detail: { url, elapsedMs: SLOW_NETWORK_MS },
        })
      );
    }
  }, SLOW_NETWORK_MS);

  const timeoutTimer = setTimeout(() => {
    const timeoutErr = new Error(`Request timed out after ${REQUEST_TIMEOUT_MS}ms`);
    timeoutErr.name = 'TimeoutError';
    controller.abort(timeoutErr);
  }, REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(input, {
      ...init,
      signal: controller.signal,
    });
    if (res.ok && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('dsa:network-ok', { detail: { url, slowFired } }));
    }
    return res;
  } catch (err) {
    if (controller.signal.aborted) {
      const reason = controller.signal.reason;
      if (reason instanceof Error && reason.name === 'TimeoutError') {
        throw reason;
      }
      if (err instanceof Error && err.name === 'AbortError' && !externalSignal?.aborted) {
        const timeoutErr = new Error(`Request timed out after ${REQUEST_TIMEOUT_MS}ms`);
        timeoutErr.name = 'TimeoutError';
        throw timeoutErr;
      }
    }
    throw err;
  } finally {
    clearTimeout(slowTimer);
    clearTimeout(timeoutTimer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export function fetchWithClientId(
  url: string,
  clientId?: string,
  init?: RequestInit
): Promise<Response> {
  const headers = new Headers(init?.headers);
  if (clientId && clientId.trim().length > 0) {
    headers.set('x-client-id', clientId.trim());
  }
  return fetchWithSlowDetection(url, {
    ...init,
    headers,
  });
}
