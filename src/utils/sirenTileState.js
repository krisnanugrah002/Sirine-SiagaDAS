export const IDENTITY_COLOR_STYLES = {
  'siren-red': {
    dot: 'bg-siren-red',
    border: 'border-siren-red',
    text: 'text-siren-red',
  },
  'primary-blue': {
    dot: 'bg-primary-blue',
    border: 'border-primary-blue',
    text: 'text-primary-blue',
  },
  'status-green': {
    dot: 'bg-status-green',
    border: 'border-status-green',
    text: 'text-status-green',
  },
  'status-amber': {
    dot: 'bg-status-amber',
    border: 'border-status-amber',
    text: 'text-status-amber',
  },
  'siren-purple': {
    dot: 'bg-siren-purple',
    border: 'border-siren-purple',
    text: 'text-siren-purple',
  },
  'siren-orange': {
    dot: 'bg-siren-orange',
    border: 'border-siren-orange',
    text: 'text-siren-orange',
  },
};

export const TILE_STATE_META = {
  AWAS: {
    key: 'AWAS',
    badgeLabel: 'AWAS',
    statusLine: 'Bunyi Panjang',
    cardClass: 'bg-surface-active border-4 border-siren-red',
    badgeClass: 'bg-siren-red text-pure-white',
    ringBorderClass: 'border-siren-red',
    circleBgClass: 'bg-siren-red',
    circleIconClass: 'text-pure-white',
    ttsBorderClass: 'border-siren-red',
    ttsLabelClass: 'text-siren-red',
    dotClass: 'bg-siren-red',
  },
  SIAGA: {
    key: 'SIAGA',
    badgeLabel: 'SIAGA',
    statusLine: 'Bunyi Putus-putus',
    cardClass: 'bg-surface-active border-4 border-status-amber',
    badgeClass: 'bg-status-amber text-on-status-amber',
    ringBorderClass: 'border-status-amber',
    circleBgClass: 'bg-status-amber',
    circleIconClass: 'text-on-status-amber',
    ttsBorderClass: 'border-status-amber',
    ttsLabelClass: 'text-status-amber',
    dotClass: 'bg-status-amber',
  },
  STANDBY: {
    key: 'STANDBY',
    badgeLabel: 'STANDBY',
    statusLine: 'Siaga Mendengarkan · Online',
    cardClass: 'bg-surface-standby border border-border-subtle',
    badgeClass: 'bg-surface-active border border-status-green text-status-green',
  },
  OFFLINE: {
    key: 'OFFLINE',
    badgeLabel: 'OFFLINE',
    statusLine: 'Putus Koneksi · Offline',
    cardClass: 'bg-surface-active border border-border-hairline opacity-75',
    badgeClass: 'bg-surface-active border border-border-subtle text-text-muted',
  },
};

export function resolveTileVisualState(tile) {
  if (!tile || tile.is_online === false) {
    return 'OFFLINE';
  }
  if (tile.audio_state === 'AWAS') {
    return 'AWAS';
  }
  if (tile.audio_state === 'SIAGA') {
    return 'SIAGA';
  }
  return 'STANDBY';
}

export function summarizeDasTileStates(tiles) {
  const counts = {
    total: 0,
    standby: 0,
    siaga: 0,
    awas: 0,
    offline: 0,
    speaking: 0,
  };

  for (const tile of tiles || []) {
    counts.total += 1;
    const state = resolveTileVisualState(tile);
    if (state === 'AWAS') {
      counts.awas += 1;
      if (!tile.acked_locally) counts.speaking += 1;
    } else if (state === 'SIAGA') {
      counts.siaga += 1;
      if (!tile.acked_locally) counts.speaking += 1;
    } else if (state === 'OFFLINE') {
      counts.offline += 1;
    } else {
      counts.standby += 1;
    }
  }

  return counts;
}
