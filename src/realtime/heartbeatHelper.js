export const HEARTBEAT_INTERVAL_MS = 30000;

export function collectOnlineSirenIds(tiles) {
  return (tiles || [])
    .filter((tile) => tile && tile.is_online !== false)
    .map((tile) => tile.siren_id);
}

export function buildWsHeartbeatPayload(onlineSirenIds, sentAt = new Date().toISOString()) {
  return {
    type: 'HEARTBEAT',
    siren_ids: Array.isArray(onlineSirenIds) ? onlineSirenIds : [],
    sent_at: sentAt,
  };
}

export async function dispatchDasHeartbeat({
  tiles,
  wsStatus,
  sendJson,
  sendRestHeartbeat,
  nowIso = new Date().toISOString(),
}) {
  const onlineIds = collectOnlineSirenIds(tiles);

  if (wsStatus === 'connected' && typeof sendJson === 'function') {
    const wsPayload = buildWsHeartbeatPayload(onlineIds, nowIso);
    if (sendJson(wsPayload)) {
      return {
        transport: 'ws',
        onlineIds,
        sentAt: nowIso,
      };
    }
  }

  if (typeof sendRestHeartbeat !== 'function' || onlineIds.length === 0) {
    return {
      transport: 'rest',
      onlineIds: [],
      sentAt: nowIso,
    };
  }

  const results = await Promise.allSettled(
    onlineIds.map((id) => sendRestHeartbeat(id, nowIso))
  );
  const succeededIds = [];
  results.forEach((res, idx) => {
    if (res.status === 'fulfilled') {
      succeededIds.push(onlineIds[idx]);
    }
  });

  return {
    transport: 'rest',
    onlineIds: succeededIds,
    sentAt: nowIso,
  };
}
