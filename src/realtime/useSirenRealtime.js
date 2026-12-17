import { useCallback, useEffect, useRef, useState } from 'react';
import { SIREN_HUB_TOKEN, WS_BASE_URL } from '../config/env';
import { syncDasActiveAlertsToTiles } from '../db/sirenDb';
import { fetchDasActiveAlerts } from '../lib/sirenApi';
import { SirenWsManager } from './sirenWsManager';

export function useSirenRealtime({
  dasId,
  enabled = true,
  onTilesUpdated,
  onWsMessage,
}) {
  const [wsStatus, setWsStatus] = useState('connecting');
  const [wsError, setWsError] = useState('');
  const [lastSyncAt, setLastSyncAt] = useState(null);

  const managerRef = useRef(null);
  const onTilesUpdatedRef = useRef(onTilesUpdated);
  onTilesUpdatedRef.current = onTilesUpdated;
  const onWsMessageRef = useRef(onWsMessage);
  onWsMessageRef.current = onWsMessage;

  useEffect(() => {
    if (!enabled || !dasId) {
      return undefined;
    }

    let cancelled = false;
    const manager = new SirenWsManager({
      wsBaseUrl: WS_BASE_URL,
      dasId,
      token: SIREN_HUB_TOKEN,
      onStatusChange: (nextStatus, errorMsg) => {
        if (cancelled) return;
        setWsStatus(nextStatus);
        if (errorMsg) {
          setWsError(errorMsg);
        } else if (nextStatus === 'connected') {
          setWsError('');
        }
      },
      onMessage: (msg) => {
        if (!cancelled && onWsMessageRef.current) {
          onWsMessageRef.current(msg);
        }
      },
      onFallbackPoll: async () => {
        try {
          const resp = await fetchDasActiveAlerts(dasId);
          const merged = await syncDasActiveAlertsToTiles(dasId, resp.alerts || []);
          if (!cancelled) {
            setLastSyncAt(new Date().toISOString());
            if (onTilesUpdatedRef.current) {
              onTilesUpdatedRef.current(merged);
            }
          }
        } catch (err) {
          if (!cancelled) {
            setWsError(err.message || 'Gagal polling active-alerts.');
          }
        }
      },
    });

    managerRef.current = manager;
    manager.start();

    return () => {
      cancelled = true;
      manager.stop();
      if (managerRef.current === manager) {
        managerRef.current = null;
      }
    };
  }, [dasId, enabled]);

  const sendJson = useCallback((payload) => {
    return managerRef.current ? managerRef.current.sendJson(payload) : false;
  }, []);

  const reconnectNow = useCallback(() => {
    managerRef.current?.reconnectNow();
  }, []);

  return {
    wsStatus,
    wsError,
    lastSyncAt,
    sendJson,
    reconnectNow,
  };
}
