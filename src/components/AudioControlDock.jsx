import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

export function AudioControlDock({
  leftLabel,
  audioState,
  onActivateOrToggleMute,
  onTestSiren,
  onStopAll,
  showTtsCaptions = true,
  onToggleTtsCaptions = null,
  backTo = '/',
  backLabel = 'Launcher',
}) {
  const { unlocked, muted, activeSirenId, activeLevel } = audioState;
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const handleFullscreenToggle = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Abaikan jika browser memblokir fullscreen
    }
  };

  return (
    <footer className="min-h-dock-h shrink-0 w-full bg-canvas border-t border-border-hairline px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-md">
      {/* Kiri: Info ruang & izin audio */}
      <div className="flex flex-wrap items-center gap-gutter-sm min-w-0">
        <span className="font-label text-label-lg text-on-canvas tabular-nums whitespace-nowrap">
          {leftLabel}
        </span>
        <span
          className={`px-gutter-sm py-0.5 rounded-pill font-label text-label-sm ${
            unlocked
              ? 'bg-surface-active border border-status-green text-status-green'
              : 'bg-surface-active border border-status-amber text-status-amber'
          }`}
        >
          {unlocked ? 'Audio Diizinkan' : 'Menunggu Aktivasi'}
        </span>
        {activeSirenId && !muted && unlocked && (
          <span
            className={`px-gutter-sm py-0.5 rounded-pill font-label text-label-sm ${
              activeLevel === 'AWAS'
                ? 'bg-siren-red text-pure-white'
                : 'bg-status-amber text-on-status-amber'
            }`}
          >
            Aktif: {activeSirenId} ({activeLevel})
          </span>
        )}
      </div>

      {/* Tengah: Kontrol Audio Ala Google Meet (reference-ui.html) */}
      <div className="flex flex-wrap items-center gap-gutter-sm">
        <button
          type="button"
          onClick={onActivateOrToggleMute}
          className={`inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2 rounded-pill font-label text-label-md transition-colors duration-state-change ease-state-change whitespace-nowrap ${
            !unlocked || !muted
              ? 'bg-primary-blue text-on-primary-blue hover:opacity-90'
              : 'bg-surface-standby text-on-surface-standby hover:bg-border-subtle'
          }`}
        >
          <span
            className="material-symbols-outlined text-title-md"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            {!unlocked || !muted ? 'volume_up' : 'volume_off'}
          </span>
          <span>
            {!unlocked
              ? 'Aktifkan Sirene'
              : muted
                ? 'Audio Dibisukan'
                : 'Audio & TTS Aktif'}
          </span>
        </button>

        <button
          type="button"
          onClick={onTestSiren}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2 rounded-pill bg-surface-standby text-on-surface-standby font-label text-label-md transition-colors duration-state-change ease-state-change hover:bg-border-subtle whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            campaign
          </span>
          <span>Uji Sirene</span>
        </button>

        <button
          type="button"
          onClick={onStopAll}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2 rounded-pill bg-siren-red text-pure-white font-label text-label-md transition-colors duration-state-change ease-state-change hover:opacity-90 whitespace-nowrap"
        >
          <span
            className="material-symbols-outlined text-title-md"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            stop
          </span>
          <span>Hentikan Semua</span>
        </button>
      </div>

      {/* Kanan: Teks TTS, Layar Penuh & Navigasi Launcher */}
      <div className="flex items-center gap-gutter-sm shrink-0">
        {onToggleTtsCaptions && (
          <button
            type="button"
            aria-pressed={showTtsCaptions}
            onClick={onToggleTtsCaptions}
            className={`inline-flex items-center gap-1.5 px-gutter-sm py-2 rounded-pill font-label text-label-md transition-colors duration-state-change ease-state-change whitespace-nowrap ${
              showTtsCaptions
                ? 'bg-surface-standby border-2 border-primary-blue text-on-canvas'
                : 'bg-surface-active border border-border-hairline text-text-muted'
            }`}
          >
            <span
              className={`material-symbols-outlined text-title-md ${
                showTtsCaptions ? 'text-primary-blue' : 'text-text-muted'
              }`}
              aria-hidden="true"
            >
              subtitles
            </span>
            <span>Teks TTS</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleFullscreenToggle}
          aria-label={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
          title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
          className="inline-flex items-center justify-center w-10 h-10 rounded-pill bg-surface-standby text-on-surface-standby transition-colors duration-state-change ease-state-change hover:bg-border-subtle"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
          </span>
        </button>

        <Link
          to={backTo}
          className="h-9 px-gutter-md rounded-pill bg-surface-standby text-on-surface-standby font-label text-label-md hover:bg-border-subtle transition-colors duration-state-change ease-state-change inline-flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            grid_view
          </span>
          <span>{backLabel}</span>
        </Link>
      </div>
    </footer>
  );
}
