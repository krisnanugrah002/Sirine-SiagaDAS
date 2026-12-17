import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DAS_CATALOG, resolveDasBySlug } from '../config/env';
import {
  getSirenTilesByDas,
  initAndSeedSirenDb,
  toggleSirenTileOnline,
} from '../db/sirenDb';
import { SirenNavbar } from '../components/SirenNavbar';

const COLOR_STYLES = {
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

export function DasRoomPage({ dasSlug }) {
  const das = resolveDasBySlug(dasSlug);
  const [tiles, setTiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setDbError('');

    initAndSeedSirenDb()
      .then(() => getSirenTilesByDas(das.das_id))
      .then((list) => {
        if (!active) return;
        setTiles(list);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setDbError(err.message || 'Gagal memuat state tile dari IndexedDB.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [das.das_id]);

  const handleToggleOnline = useCallback(async (sirenId, nextOnline) => {
    const updated = await toggleSirenTileOnline(sirenId, nextOnline);
    if (updated) {
      setTiles((prev) =>
        prev.map((item) => (item.siren_id === sirenId ? updated : item))
      );
    }
  }, []);

  const onlineCount = useMemo(
    () => tiles.filter((item) => item.is_online).length,
    [tiles]
  );

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-canvas text-on-canvas">
      <SirenNavbar activeSlug={das.slug} />

      <main className="flex-1 w-full px-gutter-md py-gutter-grid flex flex-col gap-gutter-grid">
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

        {dbError && (
          <div
            role="alert"
            className="p-gutter-sm rounded-tile bg-surface-active border border-siren-red text-siren-red font-body text-body-md"
          >
            {dbError}
          </div>
        )}

        {loading ? (
          <div className="flex-1 rounded-tile bg-surface-active border border-border-hairline flex items-center justify-center font-body text-body-md text-text-muted">
            Memuat data tile dari IndexedDB...
          </div>
        ) : (
          <section
            aria-label={`Grid Sirene ${das.label}`}
            className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-grid items-stretch"
          >
            {tiles.map((tile) => {
              const style = COLOR_STYLES[tile.color_token] || COLOR_STYLES['primary-blue'];
              return (
                <article
                  key={tile.siren_id}
                  data-siren-id={tile.siren_id}
                  className={`h-full min-h-[240px] flex flex-col justify-between p-gutter-md rounded-tile border transition-colors duration-state-change ease-state-change ${
                    tile.is_online
                      ? 'bg-surface-standby border-border-subtle'
                      : 'bg-surface-active border-border-hairline opacity-75'
                  }`}
                >
                  {/* Top Row */}
                  <header className="flex items-center justify-between gap-gutter-xs">
                    <span className="inline-flex items-center gap-1.5 font-mono text-mono-sm text-on-surface-standby tabular-nums">
                      <span
                        className={`w-2 h-2 rounded-pill shrink-0 ${
                          tile.is_online ? style.dot : 'bg-text-muted'
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        {tile.siren_id} · {tile.zone}
                      </span>
                    </span>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={tile.is_online}
                      onClick={() => handleToggleOnline(tile.siren_id, !tile.is_online)}
                      className={`h-7 px-gutter-sm rounded-pill font-label text-label-sm uppercase transition-colors duration-state-change ease-state-change ${
                        tile.is_online
                          ? 'bg-status-green text-on-status-green hover:opacity-90'
                          : 'bg-siren-red text-pure-white hover:opacity-90'
                      }`}
                    >
                      {tile.is_online ? 'ONLINE' : 'OFFLINE'}
                    </button>
                  </header>

                  {/* Center Icon + Nagari */}
                  <div className="flex flex-col items-center justify-center text-center my-gutter-xs">
                    <div
                      className={`w-16 h-16 rounded-pill bg-surface-active border-2 flex items-center justify-center mb-gutter-sm ${
                        tile.is_online ? style.border : 'border-border-subtle'
                      }`}
                    >
                      <span
                        className={`material-symbols-outlined text-2xl ${
                          tile.is_online ? style.text : 'text-text-muted'
                        }`}
                        style={{ fontVariationSettings: "'FILL' 1" }}
                        aria-hidden="true"
                      >
                        {tile.is_online ? 'campaign' : 'wifi_off'}
                      </span>
                    </div>
                    <h2 className="font-title text-title-md text-on-surface-standby leading-snug">
                      {tile.nagari_name}
                    </h2>
                    <p className="font-body text-body-sm text-text-muted mt-0.5">
                      {tile.is_online ? 'Siaga Mendengarkan · Online' : 'Simulasi Putus Koneksi · Offline'}
                    </p>
                  </div>

                  {/* Footer */}
                  <footer className="flex items-center justify-between gap-gutter-xs pt-gutter-xs border-t border-border-hairline">
                    <span className="font-body text-body-sm text-text-muted truncate">
                      {tile.siren_name}
                    </span>
                    <Link
                      to={`/siren/${tile.siren_id}`}
                      aria-label={`Buka mode tunggal ${tile.siren_id}`}
                      className="inline-flex items-center justify-center w-7 h-7 rounded-pill bg-canvas text-on-canvas hover:text-primary-blue shrink-0"
                    >
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        open_in_full
                      </span>
                    </Link>
                  </footer>
                </article>
              );
            })}
          </section>
        )}
      </main>

      {/* Bottom Control Dock */}
      <footer className="h-dock-h shrink-0 w-full bg-canvas border-t border-border-hairline px-gutter-md flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <span className="font-label text-label-lg text-on-canvas tabular-nums whitespace-nowrap">
            {das.label} · {onlineCount}/{tiles.length} Online
          </span>
        </div>
        <div className="flex items-center gap-gutter-sm shrink-0">
          <Link
            to="/"
            className="h-9 px-gutter-md rounded-pill bg-surface-standby text-on-surface-standby font-label text-label-md hover:bg-border-subtle transition-colors duration-state-change ease-state-change inline-flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              grid_view
            </span>
            <span>Launcher</span>
          </Link>
        </div>
      </footer>
    </div>
  );
}
