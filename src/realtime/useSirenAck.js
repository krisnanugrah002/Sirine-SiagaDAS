import { useCallback, useEffect, useRef, useState } from 'react';
import {
  enqueuePendingAck,
  getUnsentPendingAcks,
  markPendingAckSent,
  markTileAckedLocally,
} from '../db/sirenDb';
import { sendSirenAckRest } from '../lib/sirenApi';
import {
  DEFAULT_ACK_TIMEOUT_MS,
  dispatchSirenAck,
  flushPendingAcksQueue,
} from './ackHelper';

export function useSirenAck({
  enabled = true,
  wsStatus = 'connecting',
  connectionState = 'syncing',
  sendJson,
  operatorName = '',
  onTileUpdated,
}) {
  const [pendingAcksCount, setPendingAcksCount] = useState(0);
  const [ackingSirenIds, setAckingSirenIds] = useState(() => new Set());

  const waitersRef = useRef(new Map());
  const wsStatusRef = useRef(wsStatus);
  wsStatusRef.current = wsStatus;
  const operatorNameRef = useRef(operatorName);
  operatorNameRef.current = operatorName;
  const onTileUpdatedRef = useRef(onTileUpdated);
  onTileUpdatedRef.current = onTileUpdated;

  const refreshPendingCount = useCallback(async () => {
    const unsent = await getUnsentPendingAcks();
    setPendingAcksCount(unsent.length);
  }, []);

  const flushPendingAcks = useCallback(async () => {
    const summary = await flushPendingAcksQueue({
      getUnsentPendingAcks,
      sendRestAck: sendSirenAckRest,
      markPendingAckSent,
    });
    setPendingAcksCount(summary.remainingCount);
    return summary;
  }, []);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }
    refreshPendingCount().catch(() => {});
    return undefined;
  }, [enabled, refreshPendingCount]);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }
    if (wsStatus === 'connected' || connectionState === 'ready') {
      flushPendingAcks().catch(() => {});
    }
    const handleOnline = () => {
      flushPendingAcks().catch(() => {});
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [enabled, wsStatus, connectionState, flushPendingAcks]);

  useEffect(() => {
    return () => {
      for (const waiter of waitersRef.current.values()) {
        clearTimeout(waiter.timerId);
        waiter.resolve(false);
      }
      waitersRef.current.clear();
    };
  }, []);

  const handleAckWsMessage = useCallback((msg) => {
    if (String(msg?.type || '').toUpperCase() !== 'ACK_OK') {
      return;
    }
    const key = `${msg.alert_id}:${msg.siren_id}`;
    const waiter = waitersRef.current.get(key);
    if (waiter) {
      clearTimeout(waiter.timerId);
      waitersRef.current.delete(key);
      waiter.resolve(true);
    }
  }, []);

  const sendWsAckAndWait = useCallback(
    (wsPayload) => {
      const sent = sendJson ? sendJson(wsPayload) : false;
      if (!sent) {
        return Promise.resolve(false);
      }

      const key = `${wsPayload.alert_id}:${wsPayload.siren_id}`;
      return new Promise((resolve) => {
        const timerId = window.setTimeout(() => {
          waitersRef.current.delete(key);
          resolve(false);
        }, DEFAULT_ACK_TIMEOUT_MS);

        waitersRef.current.set(key, { resolve, timerId });
      });
    },
    [sendJson]
  );

  const ackTile = useCallback(
    async (tile) => {
      if (!tile || !tile.active_alert_id) {
        return null;
      }

      setAckingSirenIds((prev) => {
        const next = new Set(prev);
        next.add(tile.siren_id);
        return next;
      });

      try {
        const locallyAcked = await markTileAckedLocally(tile.siren_id);
        if (locallyAcked && onTileUpdatedRef.current) {
          onTileUpdatedRef.current(locallyAcked);
        }

        const outcome = await dispatchSirenAck({
          tile: locallyAcked || tile,
          customOperatorName: operatorNameRef.current,
          wsStatus: wsStatusRef.current,
          sendWsAckAndWait,
          sendRestAck: sendSirenAckRest,
          enqueuePendingAck,
        });

        await refreshPendingCount();
        return outcome;
      } finally {
        setAckingSirenIds((prev) => {
          const next = new Set(prev);
          next.delete(tile.siren_id);
          return next;
        });
      }
    },
    [refreshPendingCount, sendWsAckAndWait]
  );

  return {
    pendingAcksCount,
    ackingSirenIds,
    ackTile,
    flushPendingAcks,
    handleAckWsMessage,
  };
}
