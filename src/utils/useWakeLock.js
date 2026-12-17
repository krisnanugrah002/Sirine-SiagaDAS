import { useEffect, useRef, useState } from 'react';
import { acquireScreenWakeLock, isWakeLockSupported } from './wakeLockHelper';

export function useWakeLock({ active = false }) {
  const [wakeLockStatus, setWakeLockStatus] = useState(() =>
    isWakeLockSupported() ? 'inactive' : 'unsupported'
  );
  const sentinelRef = useRef(null);

  useEffect(() => {
    let mounted = true;

    const releaseCurrent = async () => {
      const current = sentinelRef.current;
      sentinelRef.current = null;
      if (current && !current.released) {
        try {
          await current.release();
        } catch {
          // Ignore release failures
        }
      }
    };

    const requestLock = async () => {
      if (!active) {
        await releaseCurrent();
        if (mounted) {
          setWakeLockStatus(isWakeLockSupported() ? 'inactive' : 'unsupported');
        }
        return;
      }

      if (sentinelRef.current && !sentinelRef.current.released) {
        return;
      }

      const result = await acquireScreenWakeLock();
      if (!mounted) {
        if (result.sentinel) {
          result.sentinel.release().catch(() => {});
        }
        return;
      }

      sentinelRef.current = result.sentinel;
      setWakeLockStatus(result.status);

      if (result.sentinel && typeof result.sentinel.addEventListener === 'function') {
        result.sentinel.addEventListener('release', () => {
          if (mounted && sentinelRef.current === result.sentinel) {
            sentinelRef.current = null;
            setWakeLockStatus(active ? 'inactive' : 'inactive');
          }
        });
      }
    };

    requestLock();

    const handleVisibilityChange = () => {
      if (active && document.visibilityState === 'visible') {
        requestLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      mounted = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      releaseCurrent();
    };
  }, [active]);

  return wakeLockStatus;
}
