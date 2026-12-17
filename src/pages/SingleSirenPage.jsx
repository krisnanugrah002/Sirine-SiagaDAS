import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  applyWsAlertEventInDb,
  getSirenTileById,
  initAndSeedSirenDb,
  recordTilesHeartbeatTimestamp,
  toggleSirenTileOnline,
  upsertDasSirensFromApi,
} from '../db/sirenDb';
import { fetchDasSirens, sendSirenHeartbeatRest } from '../lib/sirenApi';
import { useSirenAudio } from '../audio/useSirenAudio';
import { HEARTBEAT_INTERVAL_MS } from '../realtime/heartbeatHelper';
import { useSirenAck } from '../realtime/useSirenAck';
import { useSirenRealtime } from '../realtime/useSirenRealtime';
import { summarizeDasTileStates } from '../utils/sirenTileState';
import { ActivateSirenBanner } from '../components/ActivateSirenBanner';
import { AlertCancelledBanner } from '../components/AlertCancelledBanner';
import { AudioControlDock } from '../components/AudioControlDock';
import { SirenNavbar } from '../components/SirenNavbar';
import { SirenTileCard } from '../components/SirenTileCard';

export function SingleSirenPage() {
  const { sirenId } = useParams();
  const normalizedId = String(sirenId || 'SRN-01').toUpperCase();
  const [tile, setTile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [connectionState, setConnectionState] = useState('syncing');
  const [realtimeReady, setRealtimeReady] = useState(false);
  const [cancelledBanner, setCancelledBanner] = useState(null);
  const [operatorName, setOperatorName] = useState('');
  const [showTtsCaptions, setShowTtsCaptions] = useState(true);
  const singleTileList = useMemo(() => (tile ? [tile] : []), [tile]);
  const audioState = useSirenAudio(singleTileList);
  const summary = useMemo(() => summarizeDasTileStates(singleTileList), [singleTileList]);
  const tileRef = useRef(tile);
  tileRef.current = tile;
  const ackMessageHandlerRef = useRef(null);

  useEffect(() => {
    if (!cancelledBanner) {
      return undefined;
    }
    const timerId = window.setTimeout(() => {
      setCancelledBanner(null);
    }, 15000);
    return () => window.clearTimeout(timerId);
  }, [cancelledBanner]);

  const loadSingleSiren = useCallback(async () => {
    setLoading(true);
    setApiError('');
    setConnectionState('syncing');
    setRealtimeReady(false);
    setCancelledBanner(null);

    let localTile = null;
    try {
      await initAndSeedSirenDb();
      localTile = await getSirenTileById(normalizedId);
      setTile(localTile || null);
      setLoading(false);
      if (localTile?.das_id) {
        setRealtimeReady(true);
      }
    } catch {
      setLoading(false);
      setConnectionState('error');
      return;
    }

    if (!localTile?.das_id) {
      setConnectionState('error');
      return;
    }

    try {
      const resp = await fetchDasSirens(localTile.das_id);
      await upsertDasSirensFromApi(resp.das_id, resp.sirens);
      const updated = await getSirenTileById(normalizedId);
      setTile(updated || localTile);
      setConnectionState('ready');
    } catch (err) {
      setApiError(
        `${err.message || 'Gagal terhubung ke server SiagaDAS.'} (Menampilkan data cache IndexedDB)`
      );
      setConnectionState('error');
    }
  }, [normalizedId]);

  const handleRealtimeTilesUpdated = useCallback(
    (dasTiles) => {
      const found = (dasTiles || []).find((item) => item.siren_id === normalizedId);
      if (found) {
        setTile(found);
      }
    },
    [normalizedId]
  );

  const handleSingleWsMessage = useCallback(
    async (msg) => {
      const msgType = String(msg?.type || '').toUpperCase();
      if (msgType === 'ACK_OK') {
        ackMessageHandlerRef.current?.(msg);
        return;
      }
      if ((msgType !== 'ALERT' && msgType !== 'ALERT_CANCELLED') || !tile?.das_id) {
        return;
      }

      const outcome = await applyWsAlertEventInDb(tile.das_id, msg);
      const updated = (outcome.tiles || []).find((item) => item.siren_id === normalizedId);
      if (updated) {
        setTile(updated);
      }

      const targetsThisSiren =
        (Array.isArray(msg.siren_ids) && msg.siren_ids.includes(normalizedId)) ||
        (msg.alert_id !== undefined && tile?.active_alert_id === msg.alert_id);

      if (msgType === 'ALERT' && targetsThisSiren && outcome.changed) {
        setCancelledBanner(null);
      } else if (outcome.cancelledBanner && targetsThisSiren) {
        setCancelledBanner(outcome.cancelledBanner);
      }
    },
    [normalizedId, tile?.active_alert_id, tile?.das_id]
  );

  const { wsStatus, wsError, sendJson, reconnectNow } = useSirenRealtime({
    dasId: tile?.das_id || null,
    enabled: realtimeReady && Boolean(tile?.das_id),
    onTilesUpdated: handleRealtimeTilesUpdated,
    onWsMessage: handleSingleWsMessage,
  });

  const {
    pendingAcksCount,
    ackingSirenIds,
    ackTile,
    flushPendingAcks,
    handleAckWsMessage,
  } = useSirenAck({
    enabled: realtimeReady && Boolean(tile?.das_id),
    wsStatus,
    connectionState,
    sendJson,
    operatorName,
    onTileUpdated: useCallback(
      (updated) => {
        if (updated.siren_id === normalizedId) {
          setTile(updated);
        }
      },
      [normalizedId]
    ),
  });
  ackMessageHandlerRef.current = handleAckWsMessage;

  const sendSingleHeartbeat = useCallback(async (targetTile = null) => {
    const active = targetTile || tileRef.current;
    if (!active || active.is_online === false) {
      return;
    }
    const sentAt = new Date().toISOString();
    try {
      await sendSirenHeartbeatRest(active.siren_id, sentAt);
      await recordTilesHeartbeatTimestamp(active.das_id, [active.siren_id], sentAt);
      setTile((prev) =>
        prev && prev.siren_id === active.siren_id
          ? { ...prev, last_heartbeat_sent_at: sentAt }
          : prev
      );
    } catch {
      // Abaikan kegagalan sementara; interval 30s akan mencoba ulang
    }
  }, []);

  useEffect(() => {
    loadSingleSiren();
  }, [loadSingleSiren]);

  useEffect(() => {
    if (!realtimeReady || !tile?.das_id) {
      return undefined;
    }
    sendSingleHeartbeat();
    const timerId = window.setInterval(() => {
      sendSingleHeartbeat();
    }, HEARTBEAT_INTERVAL_MS);
    return () => window.clearInterval(timerId);
  }, [realtimeReady, tile?.das_id, sendSingleHeartbeat]);

  const handleToggleOnline = useCallback(
    async (id, nextOnline) => {
      const updated = await toggleSirenTileOnline(id, nextOnline);
      if (updated) {
        setTile(updated);
        if (updated.is_online) {
          await sendSingleHeartbeat(updated);
        }
      }
    },
    [sendSingleHeartbeat]
  );

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-canvas text-on-canvas">
      <SirenNavbar
        activeSlug={null}
        speakingCount={tile ? summary.speaking : null}
        totalCount={tile ? 1 : null}
        connectionState={connectionState}
        wsStatus={tile ? wsStatus : null}
      />

      <main className="flex-1 w-full px-gutter-md py-gutter-lg flex flex-col items-center justify-center gap-gutter-md">
        <div className="w-full max-w-2xl flex flex-col gap-gutter-sm">
          <ActivateSirenBanner
            unlocked={audioState.unlocked}
            onActivate={audioState.unlockAndTest}
          />

          <AlertCancelledBanner
            banner={cancelledBanner}
            onDismiss={() => setCancelledBanner(null)}
          />

          {(apiError || wsStatus === 'polling' || wsStatus === 'auth_error') && (
            <div
              role="status"
              className="p-gutter-sm rounded-tile bg-surface-active border border-status-amber text-on-canvas font-body text-body-md flex flex-wrap items-center justify-between gap-gutter-sm"
            >
              <span>
                {wsStatus === 'auth_error'
                  ? wsError
                  : wsStatus === 'polling'
                    ? `WebSocket terputus — fallback polling /active-alerts tiap 10 detik.${wsError ? ` (${wsError})` : ''}`
                    : apiError}
              </span>
              <div className="flex items-center gap-gutter-xs shrink-0">
                <button
                  type="button"
                  onClick={reconnectNow}
                  className="h-8 px-gutter-md rounded-pill bg-surface-standby border border-border-subtle text-on-surface-standby font-label text-label-sm hover:border-primary-blue"
                >
                  Sambungkan Ulang WS
                </button>
                <button
                  type="button"
                  onClick={loadSingleSiren}
                  className="h-8 px-gutter-md rounded-pill bg-primary-blue text-on-primary-blue font-label text-label-sm hover:opacity-90"
                >
                  Muat Ulang
                </button>
              </div>
            </div>
          )}
        </div>

        {loading ? (
          <div className="font-body text-body-md text-text-muted">
            Memuat data sirene {normalizedId}...
          </div>
        ) : !tile ? (
          <div className="p-gutter-lg rounded-tile bg-surface-active border border-border-hairline text-center flex flex-col items-center gap-gutter-md">
            <h1 className="font-title text-title-lg text-on-canvas">
              Sirene {normalizedId} Tidak Ditemukan
            </h1>
            <Link
              to="/"
              className="h-9 px-gutter-md rounded-pill bg-primary-blue text-on-primary-blue font-label text-label-md inline-flex items-center gap-1.5"
            >
              Kembali ke Launcher DAS
            </Link>
          </div>
        ) : (
          <div className="w-full max-w-xl flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm rounded-tile bg-surface-active border border-border-hairline">
              <label className="inline-flex items-center gap-1.5 font-body text-body-sm text-text-muted">
                <span>Petugas:</span>
                <input
                  type="text"
                  value={operatorName}
                  onChange={(e) => setOperatorName(e.target.value)}
                  placeholder="Otomatis per Nagari"
                  className="h-7 w-44 px-gutter-sm rounded-sm border border-border-subtle bg-canvas font-body text-body-sm text-on-canvas placeholder:text-text-muted focus:outline-none focus:border-primary-blue"
                />
              </label>
              {pendingAcksCount > 0 && (
                <button
                  type="button"
                  onClick={flushPendingAcks}
                  className="px-gutter-sm py-0.5 rounded-sm bg-status-amber font-label text-label-sm text-on-status-amber tabular-nums"
                >
                  Antrean ACK: {pendingAcksCount}
                </button>
              )}
            </div>
            <SirenTileCard
              tile={tile}
              showTtsCaptions={showTtsCaptions}
              onToggleOnline={handleToggleOnline}
              onAckTile={ackTile}
              isAcking={ackingSirenIds.has(tile.siren_id)}
            />
            <div className="flex justify-center">
              <Link
                to={`/${tile.das_id.toLowerCase()}`}
                className="h-9 px-gutter-md rounded-pill bg-surface-active border border-border-hairline text-on-canvas font-label text-label-md hover:border-primary-blue transition-colors duration-state-change ease-state-change inline-flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_back
                </span>
                <span>Kembali ke Grid {tile.das_id}</span>
              </Link>
            </div>
          </div>
        )}
      </main>

      <AudioControlDock
        leftLabel={tile ? `${tile.siren_id} · ${tile.nagari_name}` : normalizedId}
        audioState={audioState}
        onActivateOrToggleMute={
          audioState.unlocked ? audioState.toggleMute : audioState.unlockAndTest
        }
        onTestSiren={audioState.unlockAndTest}
        onStopAll={audioState.stopAll}
        showTtsCaptions={showTtsCaptions}
        onToggleTtsCaptions={() => setShowTtsCaptions((v) => !v)}
        backTo={tile ? `/${tile.das_id.toLowerCase()}` : '/'}
        backLabel={tile ? `Ruang ${tile.das_id}` : 'Launcher'}
      />
    </div>
  );
}
