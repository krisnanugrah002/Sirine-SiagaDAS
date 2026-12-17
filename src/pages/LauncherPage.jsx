import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE_URL, DAS_CATALOG, WS_BASE_URL } from '../config/env';
import { initAndSeedSirenDb } from '../db/sirenDb';
import { SirenNavbar } from '../components/SirenNavbar';

export function LauncherPage() {
  const [tiles, setTiles] = useState([]);
  const [pendingAcksCount, setPendingAcksCount] = useState(0);
  const [dbError, setDbError] = useState('');

  useEffect(() => {
    let active = true;
    initAndSeedSirenDb()
      .then((res) => {
        if (!active) return;
        setTiles(res.tiles);
        setPendingAcksCount(res.pendingAcksCount);
      })
      .catch((err) => {
        if (!active) return;
        setDbError(err.message || 'Gagal membuka IndexedDB siagadas_siren_sim.');
      });
    return () => {
      active = false;
    };
  }, []);

  const statsByDas = useMemo(() => {
    const map = {};
    for (const tile of tiles) {
      if (!map[tile.das_id]) {
        map[tile.das_id] = { total: 0, online: 0 };
      }
      map[tile.das_id].total += 1;
      if (tile.is_online) {
        map[tile.das_id].online += 1;
      }
    }
    return map;
  }, [tiles]);

  return (
    <div className="min-h-screen w-full flex flex-col bg-canvas text-on-canvas">
      <SirenNavbar activeSlug={null} />

      <main className="flex-1 w-full max-w-6xl mx-auto px-gutter-md py-gutter-lg flex flex-col gap-gutter-lg">
        {dbError && (
          <div
            role="alert"
            className="p-gutter-sm rounded-tile bg-surface-active border border-siren-red text-siren-red font-body text-body-md"
          >
            {dbError}
          </div>
        )}

        <section className="flex flex-wrap items-end justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-title text-title-lg text-on-canvas">
              Pilih Ruang Pemantau Sirene per DAS
            </h1>
            <p className="font-body text-body-md text-text-muted">
              Buka tampilan grid ala ruang rapat per Daerah Aliran Sungai atau masuk ke mode tiang tunggal per nagari.
            </p>
          </div>

          <span className="px-gutter-sm py-1 rounded-pill bg-surface-active border border-border-hairline font-mono text-mono-sm text-on-canvas tabular-nums">
            IndexedDB: {tiles.length} Tile · {pendingAcksCount} Antrean ACK
          </span>
        </section>

        <section
          aria-label="Daftar Ruang DAS"
          className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md"
        >
          {DAS_CATALOG.map((das) => {
            const stat = statsByDas[das.das_id] || {
              total: das.sirenCount,
              online: das.sirenCount,
            };
            return (
              <Link
                key={das.slug}
                to={`/${das.slug}`}
                className="p-gutter-md rounded-tile bg-surface-active border border-border-hairline hover:border-primary-blue transition-colors duration-state-change ease-state-change flex flex-col justify-between gap-gutter-md"
              >
                <div className="flex items-start justify-between gap-gutter-sm">
                  <div className="w-11 h-11 rounded-pill bg-surface-standby border border-border-subtle flex items-center justify-center shrink-0">
                    <span
                      className="material-symbols-outlined text-primary-blue text-2xl"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                      aria-hidden="true"
                    >
                      campaign
                    </span>
                  </div>
                  <span className="px-gutter-sm py-0.5 rounded-sm bg-canvas border border-border-hairline font-mono text-mono-sm text-on-canvas">
                    {das.das_id} · {das.cluster}
                  </span>
                </div>

                <div>
                  <h2 className="font-title text-title-md text-on-canvas">
                    {das.label}
                  </h2>
                  <p className="mt-1 font-body text-body-sm text-text-muted tabular-nums">
                    {stat.online}/{stat.total} sirene online · Rute /{das.slug}
                  </p>
                </div>

                <div className="pt-gutter-sm border-t border-border-hairline flex items-center justify-between font-label text-label-md text-primary-blue">
                  <span>Buka Ruang Grid</span>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </div>
              </Link>
            );
          })}
        </section>

        <section className="p-gutter-md rounded-tile bg-surface-active border border-border-hairline flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-1 min-w-0">
            <h2 className="font-title text-title-md text-on-canvas">
              Konfigurasi Koneksi & Mode Tunggal
            </h2>
            <p className="font-mono text-mono-sm text-text-muted break-all">
              REST: {API_BASE_URL} · WS: {WS_BASE_URL}
            </p>
          </div>
          <Link
            to="/siren/SRN-01"
            className="h-9 px-gutter-md rounded-pill bg-surface-standby border border-border-subtle text-on-surface-standby font-label text-label-md hover:border-primary-blue transition-colors duration-state-change ease-state-change inline-flex items-center gap-1.5 shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              fullscreen
            </span>
            <span>Contoh Mode Tunggal (/siren/SRN-01)</span>
          </Link>
        </section>
      </main>
    </div>
  );
}
