const SIREN_ALERT_LEVELS = new Set(['SIAGA', 'AWAS']);

export function applyWsEventToTiles(tiles, message) {
  if (!Array.isArray(tiles) || !message || typeof message !== 'object') {
    return { changed: false, tiles: tiles || [], cancelledBanner: null };
  }

  const eventType = String(message.type || '').toUpperCase();

  if (eventType === 'ALERT') {
    const level = String(message.level || '').toUpperCase();
    // ADR-03: Level WASPADA (atau selain SIAGA/AWAS) wajib diabaikan
    if (!SIREN_ALERT_LEVELS.has(level)) {
      return { changed: false, tiles, cancelledBanner: null };
    }

    const targetIds = new Set(
      Array.isArray(message.siren_ids) ? message.siren_ids.map(String) : []
    );
    if (targetIds.size === 0) {
      return { changed: false, tiles, cancelledBanner: null };
    }

    let changed = false;
    const nextTiles = tiles.map((tile) => {
      if (!targetIds.has(tile.siren_id)) {
        return tile;
      }
      changed = true;
      const sameAlert = tile.active_alert_id === message.alert_id;
      return {
        ...tile,
        audio_state: level,
        active_alert_id: message.alert_id ?? tile.active_alert_id ?? null,
        active_message: message.message ?? tile.active_message ?? null,
        public_info_url: message.public_info_url ?? tile.public_info_url ?? null,
        assembly_points:
          Array.isArray(message.assembly_points) && message.assembly_points.length > 0
            ? message.assembly_points
            : tile.assembly_points,
        acked_locally: sameAlert ? Boolean(tile.acked_locally) : false,
      };
    });

    return { changed, tiles: nextTiles, cancelledBanner: null };
  }

  if (eventType === 'ALERT_CANCELLED') {
    const targetIds = new Set(
      Array.isArray(message.siren_ids) ? message.siren_ids.map(String) : []
    );
    const cancelAlertId = message.alert_id ?? null;

    let changed = false;
    const nextTiles = tiles.map((tile) => {
      const matchesSiren = targetIds.has(tile.siren_id);
      const matchesActiveAlert =
        cancelAlertId !== null && tile.active_alert_id === cancelAlertId;

      if (!matchesSiren && !matchesActiveAlert) {
        return tile;
      }

      if (
        cancelAlertId !== null &&
        tile.active_alert_id !== null &&
        tile.active_alert_id !== cancelAlertId
      ) {
        return tile;
      }

      changed = true;
      return {
        ...tile,
        audio_state: 'STANDBY',
        active_alert_id: null,
        active_message: null,
        public_info_url: null,
        acked_locally: false,
      };
    });

    return {
      changed,
      tiles: nextTiles,
      cancelledBanner: {
        alert_id: cancelAlertId,
        siren_ids: Array.from(targetIds),
        message:
          message.message ||
          'Peringatan dibatalkan (alarm palsu). Kondisi sungai kembali normal.',
        resolved_at: message.resolved_at || new Date().toISOString(),
      },
    };
  }

  return { changed: false, tiles, cancelledBanner: null };
}
