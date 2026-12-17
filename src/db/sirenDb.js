import { openDB } from 'idb';
import { buildInitialSirensSeed } from '../data/sirensSeed.js';

export const SIREN_DB_NAME = 'siagadas_siren_sim';
export const SIREN_DB_VERSION = 1;
export const SIREN_STORES = ['siren_tiles', 'pending_acks'];

let dbPromise = null;

export function getSirenDb() {
  if (!dbPromise) {
    dbPromise = openDB(SIREN_DB_NAME, SIREN_DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('siren_tiles')) {
          const tileStore = db.createObjectStore('siren_tiles', {
            keyPath: 'siren_id',
          });
          tileStore.createIndex('by_das', 'das_id');
        }

        if (!db.objectStoreNames.contains('pending_acks')) {
          const ackStore = db.createObjectStore('pending_acks', {
            keyPath: 'ack_id',
            autoIncrement: true,
          });
          ackStore.createIndex('by_siren', 'siren_id');
          ackStore.createIndex('by_alert', 'alert_id');
        }
      },
    });
  }
  return dbPromise;
}

export async function initAndSeedSirenDb() {
  const db = await getSirenDb();
  const seedTiles = buildInitialSirensSeed();

  const tx = db.transaction('siren_tiles', 'readwrite');
  const store = tx.objectStore('siren_tiles');
  for (const tile of seedTiles) {
    const existing = await store.get(tile.siren_id);
    if (!existing) {
      await store.put(tile);
    }
  }
  await tx.done;

  const tiles = (await db.getAll('siren_tiles')).sort((a, b) =>
    a.siren_id.localeCompare(b.siren_id)
  );
  const pendingAcks = await db.getAll('pending_acks');

  return {
    dbName: SIREN_DB_NAME,
    stores: Array.from(db.objectStoreNames),
    tiles,
    pendingAcksCount: pendingAcks.filter((item) => !item.sent).length,
  };
}

export async function getAllSirenTiles() {
  const db = await getSirenDb();
  const all = await db.getAll('siren_tiles');
  return all.sort((a, b) => a.siren_id.localeCompare(b.siren_id));
}

export async function getSirenTilesByDas(dasId) {
  const db = await getSirenDb();
  const list = await db.getAllFromIndex('siren_tiles', 'by_das', dasId);
  return list.sort((a, b) => a.siren_id.localeCompare(b.siren_id));
}

export async function upsertDasSirensFromApi(dasId, apiSirens) {
  if (!Array.isArray(apiSirens)) {
    return getSirenTilesByDas(dasId);
  }

  const db = await getSirenDb();
  const seedById = new Map(
    buildInitialSirensSeed().map((item) => [item.siren_id, item])
  );

  const tx = db.transaction('siren_tiles', 'readwrite');
  const store = tx.objectStore('siren_tiles');

  for (const item of apiSirens) {
    const existing = await store.get(item.siren_id);
    const seed = seedById.get(item.siren_id);
    const alert = item.active_alert || null;
    const hasCriticalAlert =
      alert && (alert.level === 'AWAS' || alert.level === 'SIAGA');

    const sameAlertAsBefore =
      hasCriticalAlert &&
      existing &&
      existing.active_alert_id === alert.alert_id;

    const merged = {
      ...(seed || {}),
      ...(existing || {}),
      siren_id: item.siren_id,
      das_id: dasId,
      nagari_id: item.nagari_id,
      nagari_slug: item.nagari_slug,
      nagari_name: item.nagari_name,
      siren_name: item.siren_name,
      siren_type: item.siren_type,
      power_source: item.power_source ?? null,
      server_online_status: item.online_status,
      // Pertahankan toggle is_online lokal dari IndexedDB (NFR #4)
      is_online: existing ? Boolean(existing.is_online) : true,
      assembly_points:
        hasCriticalAlert && Array.isArray(alert.assembly_points) && alert.assembly_points.length > 0
          ? alert.assembly_points
          : Array.isArray(item.assembly_points)
            ? item.assembly_points
            : [],
      audio_state: hasCriticalAlert ? alert.level : 'STANDBY',
      active_alert_id: hasCriticalAlert ? alert.alert_id : null,
      active_message: hasCriticalAlert ? alert.message : null,
      public_info_url: hasCriticalAlert ? alert.public_info_url || null : null,
      acked_locally: hasCriticalAlert
        ? Boolean(sameAlertAsBefore && existing.acked_locally)
        : false,
    };

    await store.put(merged);
  }

  await tx.done;
  return getSirenTilesByDas(dasId);
}

export async function getSirenTileById(sirenId) {
  const db = await getSirenDb();
  return db.get('siren_tiles', sirenId);
}

export async function updateSirenTile(sirenId, patch) {
  const db = await getSirenDb();
  const current = await db.get('siren_tiles', sirenId);
  if (!current) {
    return null;
  }
  const updated = { ...current, ...patch };
  await db.put('siren_tiles', updated);
  return updated;
}

export async function toggleSirenTileOnline(sirenId, nextOnline) {
  return updateSirenTile(sirenId, { is_online: Boolean(nextOnline) });
}

export async function enqueuePendingAck({
  alert_id,
  siren_id,
  acked_by = 'Petugas Nagari',
  acked_at,
}) {
  const db = await getSirenDb();
  const entry = {
    alert_id,
    siren_id,
    acked_by,
    acked_at: acked_at || new Date().toISOString(),
    sent: false,
  };
  const ack_id = await db.add('pending_acks', entry);
  return { ...entry, ack_id };
}

export async function getUnsentPendingAcks() {
  const db = await getSirenDb();
  const all = await db.getAll('pending_acks');
  return all
    .filter((item) => !item.sent)
    .sort((a, b) => a.ack_id - b.ack_id);
}

export async function markPendingAckSent(ackId) {
  const db = await getSirenDb();
  const row = await db.get('pending_acks', ackId);
  if (!row) {
    return null;
  }
  const updated = { ...row, sent: true };
  await db.put('pending_acks', updated);
  return updated;
}
