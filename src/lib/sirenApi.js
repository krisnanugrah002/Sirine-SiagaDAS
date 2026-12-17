import { API_BASE_URL, SIREN_HUB_TOKEN } from '../config/env.js';

async function parseJsonSafe(response) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return null;
  }
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function buildSirenApiError(status, payload, fallbackMessage) {
  const message =
    payload?.error?.message ||
    payload?.detail ||
    fallbackMessage ||
    `Permintaan gagal dengan status HTTP ${status}.`;
  const err = new Error(message);
  err.status = status;
  err.code = payload?.error?.code || `HTTP_${status}`;
  err.responsePayload = payload;
  return err;
}

export async function fetchDasSirens(dasId) {
  const url = `${API_BASE_URL}/das/${encodeURIComponent(dasId)}/sirens`;
  const headers = {
    Accept: 'application/json',
  };
  if (SIREN_HUB_TOKEN) {
    headers.Authorization = `Bearer ${SIREN_HUB_TOKEN}`;
  }

  let response;
  try {
    response = await fetch(url, { method: 'GET', headers });
  } catch (networkErr) {
    const err = new Error('Gagal terhubung ke server SiagaDAS.');
    err.isNetworkError = true;
    err.cause = networkErr;
    throw err;
  }

  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw buildSirenApiError(
      response.status,
      payload,
      `Gagal memuat daftar sirene untuk ${dasId}.`
    );
  }

  return payload;
}

export async function fetchDasActiveAlerts(dasId) {
  const url = `${API_BASE_URL}/das/${encodeURIComponent(dasId)}/sirens/active-alerts`;
  const headers = {
    Accept: 'application/json',
  };
  if (SIREN_HUB_TOKEN) {
    headers.Authorization = `Bearer ${SIREN_HUB_TOKEN}`;
  }

  let response;
  try {
    response = await fetch(url, { method: 'GET', headers });
  } catch (networkErr) {
    const err = new Error('Gagal melakukan polling active-alerts ke server SiagaDAS.');
    err.isNetworkError = true;
    err.cause = networkErr;
    throw err;
  }

  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw buildSirenApiError(
      response.status,
      payload,
      `Gagal mengambil active-alerts untuk ${dasId}.`
    );
  }

  return payload;
}

export async function sendSirenHeartbeatRest(sirenId, sentAt = new Date().toISOString()) {
  const url = `${API_BASE_URL}/sirens/${encodeURIComponent(sirenId)}/heartbeat`;
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (SIREN_HUB_TOKEN) {
    headers.Authorization = `Bearer ${SIREN_HUB_TOKEN}`;
  }

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({ sent_at: sentAt }),
    });
  } catch (networkErr) {
    const err = new Error(`Gagal mengirim heartbeat REST untuk ${sirenId}.`);
    err.isNetworkError = true;
    err.cause = networkErr;
    throw err;
  }

  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw buildSirenApiError(
      response.status,
      payload,
      `Gagal mengirim heartbeat REST untuk ${sirenId}.`
    );
  }

  return payload;
}

export async function sendSirenAckRest({
  sirenId,
  alertId,
  ackedBy,
  ackedAt = new Date().toISOString(),
}) {
  const url = `${API_BASE_URL}/sirens/${encodeURIComponent(sirenId)}/ack`;
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (SIREN_HUB_TOKEN) {
    headers.Authorization = `Bearer ${SIREN_HUB_TOKEN}`;
  }

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        alert_id: alertId,
        acked_by: ackedBy,
        acked_at: ackedAt,
      }),
    });
  } catch (networkErr) {
    const err = new Error(`Gagal mengirim ACK REST untuk ${sirenId}.`);
    err.isNetworkError = true;
    err.cause = networkErr;
    throw err;
  }

  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw buildSirenApiError(
      response.status,
      payload,
      `Gagal mengirim ACK REST untuk ${sirenId}.`
    );
  }

  return payload;
}
