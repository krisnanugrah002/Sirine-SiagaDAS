export const DEFAULT_ACK_TIMEOUT_MS = 3000;

export function resolveAckedBy(tile, customOperatorName = '') {
  const custom = String(customOperatorName || '').trim();
  if (custom) {
    return custom;
  }
  const area = tile?.nagari_name || tile?.siren_id || 'Nagari';
  return `Petugas ${area}`;
}

export function buildWsAckPayload({ alertId, sirenId, ackedBy, ackedAt }) {
  return {
    type: 'ACK',
    alert_id: alertId,
    siren_id: sirenId,
    acked_by: ackedBy,
    acked_at: ackedAt,
  };
}

export async function dispatchSirenAck({
  tile,
  customOperatorName = '',
  wsStatus,
  sendWsAckAndWait,
  sendRestAck,
  enqueuePendingAck,
  nowIso = new Date().toISOString(),
}) {
  const alertId = tile?.active_alert_id;
  const sirenId = tile?.siren_id;
  if (!alertId || !sirenId) {
    return { delivered: false, transport: 'none', queued: false };
  }

  const ackedBy = resolveAckedBy(tile, customOperatorName);

  if (wsStatus === 'connected' && typeof sendWsAckAndWait === 'function') {
    try {
      const wsPayload = buildWsAckPayload({
        alertId,
        sirenId,
        ackedBy,
        ackedAt: nowIso,
      });
      const wsConfirmed = await sendWsAckAndWait(wsPayload);
      if (wsConfirmed) {
        return {
          delivered: true,
          transport: 'ws',
          queued: false,
          ackedBy,
          ackedAt: nowIso,
        };
      }
    } catch {
      // Lanjut fallback ke REST
    }
  }

  if (typeof sendRestAck === 'function') {
    try {
      await sendRestAck({
        sirenId,
        alertId,
        ackedBy,
        ackedAt: nowIso,
      });
      return {
        delivered: true,
        transport: 'rest',
        queued: false,
        ackedBy,
        ackedAt: nowIso,
      };
    } catch {
      // Lanjut simpan ke pending_acks IndexedDB
    }
  }

  if (typeof enqueuePendingAck === 'function') {
    const saved = await enqueuePendingAck({
      alert_id: alertId,
      siren_id: sirenId,
      acked_by: ackedBy,
      acked_at: nowIso,
    });
    return {
      delivered: false,
      transport: 'offline_queue',
      queued: true,
      ackedBy,
      ackedAt: nowIso,
      pendingRecord: saved,
    };
  }

  return { delivered: false, transport: 'none', queued: false };
}

export async function flushPendingAcksQueue({
  getUnsentPendingAcks,
  sendRestAck,
  markPendingAckSent,
}) {
  const pending = await getUnsentPendingAcks();
  if (!pending || pending.length === 0) {
    return { total: 0, sentCount: 0, remainingCount: 0 };
  }

  let sentCount = 0;
  for (const item of pending) {
    try {
      await sendRestAck({
        sirenId: item.siren_id,
        alertId: item.alert_id,
        ackedBy: item.acked_by,
        ackedAt: item.acked_at,
      });
      await markPendingAckSent(item.ack_id);
      sentCount += 1;
    } catch (err) {
      // Hentikan batch flush saat jaringan masih putus; lewati hanya jika 404/400 permanen
      if (!err?.isNetworkError && (err?.status === 400 || err?.status === 404)) {
        await markPendingAckSent(item.ack_id);
        sentCount += 1;
      } else {
        break;
      }
    }
  }

  const remaining = await getUnsentPendingAcks();
  return {
    total: pending.length,
    sentCount,
    remainingCount: remaining.length,
  };
}
