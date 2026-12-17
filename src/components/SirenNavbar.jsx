import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DAS_CATALOG } from '../config/env';

function formatWibClock(date) {
  return `${new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  }).format(date)} WIB`;
}

export function SirenNavbar({
  activeSlug = null,
  speakingCount = null,
  totalCount = null,
  connectionState = 'syncing',
  wsStatus = null,
  wakeLockStatus = null,
}) {
  const [clockLabel, setClockLabel] = useState(() => formatWibClock(new Date()));

  const wakeMeta =
    wakeLockStatus === 'active'
      ? { dot: 'bg-status-green', label: 'Wake Lock Aktif' }
      : wakeLockStatus === 'unsupported'
        ? { dot: 'bg-status-amber', label: 'Wake Lock Fallback' }
        : wakeLockStatus === 'error'
          ? { dot: 'bg-siren-red', label: 'Wake Lock Gagal' }
          : wakeLockStatus === 'inactive'
            ? { dot: 'bg-text-muted', label: 'Wake Lock Siap' }
            : null;

  const statusMeta = wsStatus
    ? wsStatus === 'connected'
      ? { dot: 'bg-status-green', label: 'WebSocket Terhubung' }
      : wsStatus === 'auth_error'
        ? { dot: 'bg-siren-red', label: 'Token WS Ditolak' }
        : wsStatus === 'polling'
          ? { dot: 'bg-siren-red', label: 'Terputus / Polling' }
          : { dot: 'bg-status-amber', label: 'Menghubungkan WS...' }
    : connectionState === 'ready'
      ? { dot: 'bg-status-green', label: 'Server API Terhubung' }
      : connectionState === 'error'
        ? { dot: 'bg-siren-red', label: 'Mode Cache Lokal' }
        : { dot: 'bg-status-amber', label: 'Menghubungkan API...' };

  useEffect(() => {
    const id = window.setInterval(() => {
      setClockLabel(formatWibClock(new Date()));
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <header className="h-navbar-h shrink-0 w-full bg-canvas border-b border-border-hairline px-gutter-md flex items-center justify-between gap-gutter-md">
      {/* Kiri: Ikon & Judul */}
      <Link to="/" className="flex items-center gap-gutter-sm min-w-0 hover:opacity-90">
        <div className="w-9 h-9 rounded-pill bg-surface-active flex items-center justify-center shrink-0">
          <span
            className="material-symbols-outlined text-on-canvas text-title-lg"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            graphic_eq
          </span>
        </div>
        <div className="flex flex-col min-w-0">
          <span className="font-title text-title-lg text-on-canvas leading-tight truncate">
            Web Sirene Virtual
          </span>
          <span className="font-body text-body-sm text-text-muted leading-tight truncate">
            SiagaDAS · Pemantau Audio & TTS
          </span>
        </div>
      </Link>

      {/* Tengah: Switcher DAS Ala Google Meet */}
      <nav aria-label="Pemilih Daerah Aliran Sungai" className="hidden md:block">
        <div className="inline-flex items-center p-gutter-xs rounded-pill bg-surface-active border border-border-hairline gap-gutter-xs">
          {DAS_CATALOG.map((das) => {
            const isSelected = activeSlug === das.slug;
            return (
              <Link
                key={das.slug}
                to={`/${das.slug}`}
                aria-current={isSelected ? 'page' : undefined}
                className={`px-gutter-md py-1.5 rounded-pill font-label text-label-md transition-colors duration-state-change ease-state-change whitespace-nowrap ${
                  isSelected
                    ? 'bg-primary-blue text-on-primary-blue'
                    : 'bg-transparent text-text-muted hover:text-on-canvas'
                }`}
              >
                {das.label}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Kanan: Status Koneksi, Wake Lock, Counter Bersuara & Jam WIB */}
      <div className="flex items-center gap-gutter-sm shrink-0">
        {wakeMeta && (
          <span
            role="status"
            className="hidden xl:inline-flex items-center gap-1.5 px-gutter-sm py-1.5 rounded-pill bg-surface-active border border-border-hairline text-on-canvas font-label text-label-sm"
          >
            <span
              className={`w-2 h-2 rounded-pill shrink-0 ${wakeMeta.dot}`}
              aria-hidden="true"
            />
            <span>{wakeMeta.label}</span>
          </span>
        )}
        <span
          role="status"
          className="inline-flex items-center gap-2 px-gutter-sm py-1.5 rounded-pill bg-surface-active border border-border-hairline text-on-canvas font-label text-label-md"
        >
          <span
            className={`w-2.5 h-2.5 rounded-pill shrink-0 ${statusMeta.dot}`}
            aria-hidden="true"
          />
          <span>{statusMeta.label}</span>
        </span>
        {speakingCount !== null && totalCount !== null && (
          <span
            role="status"
            className={`inline-flex items-center px-gutter-sm py-1.5 rounded-pill font-label text-label-md tabular-nums ${
              speakingCount > 0
                ? 'bg-siren-red text-pure-white'
                : 'bg-surface-active border border-border-hairline text-text-muted'
            }`}
          >
            {speakingCount}/{totalCount} Bersuara
          </span>
        )}
        <span className="font-mono text-label-lg text-on-canvas tabular-nums pl-gutter-xs">
          {clockLabel}
        </span>
      </div>
    </header>
  );
}
