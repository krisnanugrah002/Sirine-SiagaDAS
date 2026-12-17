export const RECONNECT_BASE_MS = 1000;
export const RECONNECT_MAX_MS = 30000;
export const FALLBACK_POLL_INTERVAL_MS = 10000;
export const WS_CLOSE_POLICY_VIOLATION = 1008;

export function computeReconnectDelayMs(attempt) {
  const safeAttempt = Math.max(0, Number(attempt) || 0);
  return Math.min(RECONNECT_MAX_MS, RECONNECT_BASE_MS * 2 ** safeAttempt);
}

export function buildSirenWsUrl({ wsBaseUrl, dasId, token }) {
  const cleanBase = String(wsBaseUrl || '').replace(/\/+$/, '');
  const cleanDas = encodeURIComponent(String(dasId || '').trim());
  const baseEndpoint = `${cleanBase}/sirens/das/${cleanDas}`;
  if (!token) {
    return baseEndpoint;
  }
  return `${baseEndpoint}?token=${encodeURIComponent(String(token).trim())}`;
}
