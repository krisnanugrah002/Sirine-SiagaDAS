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
