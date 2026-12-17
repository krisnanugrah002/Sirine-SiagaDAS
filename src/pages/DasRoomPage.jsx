import { Link } from 'react-router-dom';
import { DAS_CATALOG, resolveDasBySlug } from '../config/env';
import { SirenNavbar } from '../components/SirenNavbar';

export function DasRoomPage({ dasSlug }) {
  const das = resolveDasBySlug(dasSlug);

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-canvas text-on-canvas">
      <SirenNavbar activeSlug={das.slug} />

      <main className="flex-1 w-full px-gutter-md py-gutter-md flex flex-col gap-gutter-md">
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

        <section className="flex-1 rounded-tile bg-surface-active border border-border-hairline p-gutter-lg flex flex-col items-center justify-center text-center gap-gutter-sm">
          <div className="w-14 h-14 rounded-pill bg-surface-standby border border-border-subtle flex items-center justify-center">
            <span
              className="material-symbols-outlined text-primary-blue text-2xl"
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              sensors
            </span>
          </div>
          <h1 className="font-title text-title-lg text-on-canvas">
            Ruang Grid {das.label}
          </h1>
          <p className="max-w-xl font-body text-body-md text-text-muted">
            Kerangka rute <span className="font-mono text-on-canvas">/{das.slug}</span> ({das.das_id} · {das.sirenCount} unit sirene nagari) telah aktif. Penyimpanan IndexedDB, daftar sirene live, dan grid tile akan ditambahkan pada issue berikutnya (`SRN-02`, `SRN-03`, `SRN-06`).
          </p>
          <div className="mt-gutter-sm flex flex-wrap items-center justify-center gap-gutter-sm">
            <Link
              to="/"
              className="h-9 px-gutter-md rounded-pill bg-surface-standby text-on-surface-standby font-label text-label-md hover:bg-border-subtle transition-colors duration-state-change ease-state-change inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_back
              </span>
              <span>Kembali ke Launcher</span>
            </Link>
            <Link
              to="/siren/SRN-01"
              className="h-9 px-gutter-md rounded-pill bg-primary-blue text-on-primary-blue font-label text-label-md hover:opacity-90 transition-colors duration-state-change ease-state-change inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                fullscreen
              </span>
              <span>Mode Tunggal</span>
            </Link>
          </div>
        </section>
      </main>

      {/* Bottom Control Dock Shell (72px sesuai reference-ui.html) */}
      <footer className="h-dock-h shrink-0 w-full bg-canvas border-t border-border-hairline px-gutter-md flex items-center justify-between gap-gutter-md">
        <div className="font-label text-label-lg text-on-canvas tabular-nums truncate">
          {das.label} · {das.sirenCount} Sirene
        </div>
        <div className="font-body text-body-sm text-text-muted">
          Kontrol Audio, Uji Sirene & Wake Lock akan diaktifkan pada SRN-05 / SRN-10.
        </div>
      </footer>
    </div>
  );
}
