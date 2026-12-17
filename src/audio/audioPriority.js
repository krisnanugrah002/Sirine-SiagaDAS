export const AUDIO_LEVEL_RANK = {
  STANDBY: 0,
  CANCELLED: 0,
  WASPADA: 0,
  SIAGA: 1,
  AWAS: 2,
};

export const SIREN_PATTERN_CONFIG = {
  SIAGA: {
    mode: 'intermittent',
    label: 'Bunyi Putus-putus',
    frequencyHz: 780,
    pulseDurationMs: 450,
    gapDurationMs: 300,
    pulseCount: 3,
  },
  AWAS: {
    mode: 'continuous',
    label: 'Bunyi Panjang Terus-menerus',
    frequencyHz: 940,
    sweepHighHz: 1080,
    durationMs: 3000,
  },
  TEST: {
    mode: 'test',
    label: 'Tes Bunyi 1 Detik',
    frequencyHz: 880,
    durationMs: 1000,
  },
};

export function isAudibleTile(tile) {
  if (!tile) {
    return false;
  }
  if (tile.is_online === false || tile.acked_locally) {
    return false;
  }
  return tile.audio_state === 'AWAS' || tile.audio_state === 'SIAGA';
}

export function selectActiveAudioTarget(tiles) {
  if (!Array.isArray(tiles) || tiles.length === 0) {
    return null;
  }

  let winner = null;
  let winnerRank = 0;

  for (const tile of tiles) {
    if (!isAudibleTile(tile)) {
      continue;
    }
    const rank = AUDIO_LEVEL_RANK[tile.audio_state] || 0;
    if (rank > winnerRank) {
      winner = tile;
      winnerRank = rank;
    }
  }

  return winner;
}

export function buildTtsAnnouncementText(tile) {
  if (!tile || !isAudibleTile(tile)) {
    return '';
  }

  const levelWord = tile.audio_state === 'AWAS' ? 'AWAS' : 'SIAGA';
  const nagariPart = tile.nagari_name || tile.siren_id;
  const messagePart = tile.active_message
    ? String(tile.active_message).trim()
    : levelWord === 'AWAS'
      ? 'Segera lakukan evakuasi ke titik kumpul aman terdekat.'
      : 'Harap bersiap dan pantau arahan petugas nagari.';

  const assemblyNames = Array.isArray(tile.assembly_points)
    ? tile.assembly_points
        .map((pt) => (typeof pt === 'string' ? pt : pt?.name || pt?.point_name || ''))
        .filter(Boolean)
    : [];

  const assemblyPart =
    assemblyNames.length > 0
      ? ` Titik kumpul aman: ${assemblyNames.join(', ')}.`
      : '';

  return `Peringatan ${levelWord} untuk ${nagariPart}. ${messagePart}${assemblyPart}`;
}
