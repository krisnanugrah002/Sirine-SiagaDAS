import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  getSirenTileById,
  initAndSeedSirenDb,
  toggleSirenTileOnline,
} from '../db/sirenDb';
import { useSirenAudio } from '../audio/useSirenAudio';
import { ActivateSirenBanner } from '../components/ActivateSirenBanner';
import { AudioControlDock } from '../components/AudioControlDock';
import { SirenNavbar } from '../components/SirenNavbar';

export function SingleSirenPage() {
  const { sirenId } = useParams();
  const normalizedId = String(sirenId || 'SRN-01').toUpperCase();
  const [tile, setTile] = useState(null);
  const [loading, setLoading] = useState(true);
  const singleTileList = useMemo(() => (tile ? [tile] : []), [tile]);
  const audioState = useSirenAudio(singleTileList);

  useEffect(() => {
    let active = true;
    setLoading(true);
    initAndSeedSirenDb()
      .then(() => getSirenTileById(normalizedId))
      .then((found) => {
        if (!active) return;
        setTile(found || null);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [normalizedId]);

  const handleToggleOnline = async () => {
    if (!tile) return;
    const updated = await toggleSirenTileOnline(tile.siren_id, !tile.is_online);
    if (updated) {
      setTile(updated);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-canvas text-on-canvas">
      <SirenNavbar activeSlug={null} />

      <main className="flex-1 w-full px-gutter-md py-gutter-lg flex flex-col items-center justify-center gap-gutter-md">
        <div className="w-full max-w-2xl">
          <ActivateSirenBanner
            unlocked={audioState.unlocked}
            onActivate={audioState.unlockAndTest}
          />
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
          <article
            aria-label={`Mode Tunggal ${tile.siren_id}`}
            className="w-full max-w-lg p-gutter-lg rounded-tile bg-surface-standby border border-border-subtle flex flex-col items-center text-center gap-gutter-md"
          >
            <div className="w-full flex items-center justify-between gap-gutter-sm">
              <span className="px-gutter-sm py-0.5 rounded-sm bg-canvas font-mono text-mono-sm text-on-canvas">
                {tile.siren_id} · {tile.das_id} · {tile.zone}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={tile.is_online}
                onClick={handleToggleOnline}
                className={`h-8 px-gutter-md rounded-pill font-label text-label-sm uppercase transition-colors duration-state-change ease-state-change ${
                  tile.is_online
                    ? 'bg-status-green text-on-status-green hover:opacity-90'
                    : 'bg-siren-red text-pure-white hover:opacity-90'
                }`}
              >
                {tile.is_online ? 'ONLINE' : 'OFFLINE'}
              </button>
            </div>

            <div
              className={`w-20 h-20 rounded-pill bg-surface-active border-2 flex items-center justify-center ${
                tile.is_online ? 'border-primary-blue' : 'border-border-subtle'
              }`}
            >
              <span
                className={`material-symbols-outlined text-3xl ${
                  tile.is_online ? 'text-primary-blue' : 'text-text-muted'
                }`}
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                {tile.is_online ? 'campaign' : 'wifi_off'}
              </span>
            </div>

            <div>
              <h1 className="font-title text-title-lg text-on-canvas">
                {tile.nagari_name}
              </h1>
              <p className="mt-1 font-body text-body-sm text-text-muted">
                {tile.siren_name} · {tile.is_online ? 'Siaga Mendengarkan · Online' : 'Simulasi Putus Koneksi · Offline'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
              <Link
                to={`/${tile.das_id.toLowerCase()}`}
                className="h-9 px-gutter-md rounded-pill bg-surface-active border border-border-hairline text-on-canvas font-label text-label-md hover:border-primary-blue transition-colors duration-state-change ease-state-change inline-flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_back
                </span>
                <span>Kembali ke Ruang {tile.das_id}</span>
              </Link>
              <Link
                to="/"
                className="h-9 px-gutter-md rounded-pill bg-primary-blue text-on-primary-blue font-label text-label-md hover:opacity-90 transition-colors duration-state-change ease-state-change inline-flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  home
                </span>
                <span>Launcher</span>
              </Link>
            </div>
          </article>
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
        backTo={tile ? `/${tile.das_id.toLowerCase()}` : '/'}
        backLabel={tile ? `Ruang ${tile.das_id}` : 'Launcher'}
      />
    </div>
  );
}
