import { Link } from 'react-router-dom';
import { API_BASE_URL, DAS_CATALOG, WS_BASE_URL } from '../config/env';
import { SirenNavbar } from '../components/SirenNavbar';

export function LauncherPage() {
  return (
    <div className="min-h-screen w-full flex flex-col bg-canvas text-on-canvas">
      <SirenNavbar activeSlug={null} />

      <main className="flex-1 w-full max-w-6xl mx-auto px-gutter-md py-gutter-lg flex flex-col gap-gutter-lg">
        <section className="flex flex-col gap-gutter-xs">
          <h1 className="font-title text-title-lg text-on-canvas">
            Pilih Ruang Pemantau Sirene per DAS
          </h1>
          <p className="font-body text-body-md text-text-muted">
            Buka tampilan grid ala ruang rapat per Daerah Aliran Sungai atau masuk ke mode tiang tunggal per nagari.
          </p>
        </section>

        <section
          aria-label="Daftar Ruang DAS"
          className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md"
        >
          {DAS_CATALOG.map((das) => (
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
                  {das.sirenCount} tiang sirene nagari · Rute /{das.slug}
                </p>
              </div>

              <div className="pt-gutter-sm border-t border-border-hairline flex items-center justify-between font-label text-label-md text-primary-blue">
                <span>Buka Ruang Grid</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_forward
                </span>
              </div>
            </Link>
          ))}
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
