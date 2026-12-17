import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DAS_CATALOG, resolveDasBySlug } from '../config/env';
import {
  applyWsAlertEventInDb,
  getSirenTilesByDas,
  initAndSeedSirenDb,
  toggleSirenTileOnline,
  upsertDasSirensFromApi,
} from '../db/sirenDb';
import { fetchDasSirens } from '../lib/sirenApi';
import { useSirenAudio } from '../audio/useSirenAudio';
import { useSirenRealtime } from '../realtime/useSirenRealtime';
import { summarizeDasTileStates } from '../utils/sirenTileState';
import { ActivateSirenBanner } from '../components/ActivateSirenBanner';
import { AlertCancelledBanner } from '../components/AlertCancelledBanner';
import { AudioControlDock } from '../components/AudioControlDock';
import { SirenNavbar } from '../components/SirenNavbar';
import { SirenStatusBar } from '../components/SirenStatusBar';
import { SirenTileCard } from '../components/SirenTileCard';

export function DasRoomPage({ dasSlug }) {
  const das = resolveDasBySlug(dasSlug);
  const [tiles, setTiles] = useState([]);
  const [dasServerName, setDasServerName] = useState('');
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState('');
  const [apiError, setApiError] = useState('');
  const [connectionState, setConnectionState] = useState('syncing');
  const [realtimeReady, setRealtimeReady] = useState(false);
  const [cancelledBanner, setCancelledBanner] = useState(null);
  const [showTtsCaptions, setShowTtsCaptions] = useState(true);
  const audioState = useSirenAudio(tiles);

  useEffect(() => {
    if (!cancelledBanner) {
      return undefined;
    }
    const timerId = window.setTimeout(() => {
      setCancelledBanner(null);
    }, 15000);
    return () => window.clearTimeout(timerId);
  }, [cancelledBanner]);

  const loadDasRoom = useCallback(async () => {
    setLoading(true);
    setDbError('');
    setApiError('');
    setConnectionState('syncing');
    setRealtimeReady(false);
    setCancelledBanner(null);

    try {
      await initAndSeedSirenDb();
      const cached = await getSirenTilesByDas(das.das_id);
      setTiles(cached);
      setLoading(false);
      setRealtimeReady(true);
    } catch (err) {
      setDbError(err.message || 'Gagal memuat state tile dari IndexedDB.');
      setLoading(false);
      setConnectionState('error');
      return;
    }

    try {
      const resp = await fetchDasSirens(das.das_id);
      setDasServerName(resp.das_name || '');
      const merged = await upsertDasSirensFromApi(resp.das_id, resp.sirens);
      setTiles(merged);
      setConnectionState('ready');
    } catch (err) {
      setApiError(
        `${err.message || 'Gagal terhubung ke server SiagaDAS.'} (Menampilkan data cache IndexedDB)`
      );
      setConnectionState('error');
    }
  }, [das.das_id]);

  const handleWsMessage = useCallback(
    async (msg) => {
      const msgType = String(msg?.type || '').toUpperCase();
      if (msgType !== 'ALERT' && msgType !== 'ALERT_CANCELLED') {
        return;
      }

      const outcome = await applyWsAlertEventInDb(das.das_id, msg);
      if (outcome.changed) {
        setTiles(outcome.tiles);
      }
      if (msgType === 'ALERT' && outcome.changed) {
        setCancelledBanner(null);
      } else if (outcome.cancelledBanner) {
        setCancelledBanner(outcome.cancelledBanner);
      }
    },
    [das.das_id]
  );

  const { wsStatus, wsError, reconnectNow } = useSirenRealtime({
    dasId: das.das_id,
    enabled: realtimeReady,
    onTilesUpdated: setTiles,
    onWsMessage: handleWsMessage,
  });

  useEffect(() => {
    loadDasRoom();
  }, [loadDasRoom]);

  const handleToggleOnline = useCallback(async (sirenId, nextOnline) => {
    const updated = await toggleSirenTileOnline(sirenId, nextOnline);
    if (updated) {
      setTiles((prev) =>
        prev.map((item) => (item.siren_id === sirenId ? updated : item))
      );
    }
  }, []);

  const summary = useMemo(() => summarizeDasTileStates(tiles), [tiles]);
  const onlineCount = summary.total - summary.offline;
  const displayDasLabel = dasServerName
    ? `${das.das_id} · ${dasServerName}`
    : das.label;

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-canvas text-on-canvas">
      <SirenNavbar
        activeSlug={das.slug}
        speakingCount={summary.speaking}
        totalCount={summary.total}
        connectionState={connectionState}
        wsStatus={wsStatus}
      />

      <main className="flex-1 w-full px-gutter-md py-gutter-grid flex flex-col gap-gutter-grid">
        <ActivateSirenBanner
          unlocked={audioState.unlocked}
          onActivate={audioState.unlockAndTest}
        />

        <AlertCancelledBanner
          banner={cancelledBanner}
          onDismiss={() => setCancelledBanner(null)}
        />

        {/* Switcher Mobile */}
        <div className="flex md:hidden flex-wrap gap-gutter-xs">
          {DAS_CATALOG.map((item) => (
            <Link
              key={item.slug}
              to={`/${item.slug}`}
              className={`px-gutter-sm py-1.5 rounded-pill font-label text-label-sm ${
                item.slug === das.slug
                  ? 'bg-primary-blue text-on-primary-blue'
                  : 'bg-surface-active text-text-muted border border-border-hairline'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <SirenStatusBar summary={summary} />

        {dbError && (
          <div
            role="alert"
            className="p-gutter-sm rounded-tile bg-surface-active border border-siren-red text-siren-red font-body text-body-md"
          >
            {dbError}
          </div>
        )}

        {(apiError || wsStatus === 'polling' || wsStatus === 'auth_error') && (
          <div
            role="status"
            className="p-gutter-sm rounded-tile bg-surface-active border border-status-amber text-on-canvas font-body text-body-md flex flex-wrap items-center justify-between gap-gutter-sm"
          >
            <span>
              {wsStatus === 'auth_error'
                ? wsError
                : wsStatus === 'polling'
                  ? `WebSocket terputus — menjalankan fallback polling /active-alerts tiap 10 detik.${wsError ? ` (${wsError})` : ''}`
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
                onClick={loadDasRoom}
                className="h-8 px-gutter-md rounded-pill bg-primary-blue text-on-primary-blue font-label text-label-sm hover:opacity-90"
              >
                Muat Ulang
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex-1 rounded-tile bg-surface-active border border-border-hairline flex items-center justify-center font-body text-body-md text-text-muted">
            Memuat data tile dari IndexedDB...
          </div>
        ) : (
          <section
            aria-label={`Grid Sirene ${displayDasLabel}`}
            className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-grid items-stretch"
          >
            {tiles.map((tile) => (
              <SirenTileCard
                key={tile.siren_id}
                tile={tile}
                showTtsCaptions={showTtsCaptions}
                onToggleOnline={handleToggleOnline}
              />
            ))}
          </section>
        )}
      </main>

      <AudioControlDock
        leftLabel={`${displayDasLabel} · ${onlineCount}/${summary.total} Online`}
        audioState={audioState}
        onActivateOrToggleMute={
          audioState.unlocked ? audioState.toggleMute : audioState.unlockAndTest
        }
        onTestSiren={audioState.unlockAndTest}
        onStopAll={audioState.stopAll}
        showTtsCaptions={showTtsCaptions}
        onToggleTtsCaptions={() => setShowTtsCaptions((v) => !v)}
        backTo="/"
        backLabel="Launcher"
      />
    </div>
  );
}
