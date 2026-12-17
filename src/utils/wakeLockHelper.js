export function isWakeLockSupported(nav = typeof navigator !== 'undefined' ? navigator : null) {
  return Boolean(nav && nav.wakeLock && typeof nav.wakeLock.request === 'function');
}

export async function acquireScreenWakeLock(
  nav = typeof navigator !== 'undefined' ? navigator : null
) {
  if (!isWakeLockSupported(nav)) {
    return { status: 'unsupported', sentinel: null };
  }

  try {
    const sentinel = await nav.wakeLock.request('screen');
    return { status: 'active', sentinel };
  } catch {
    return { status: 'error', sentinel: null };
  }
}
