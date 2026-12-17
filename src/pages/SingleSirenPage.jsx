import { Link, useParams } from 'react-router-dom';
import { SirenNavbar } from '../components/SirenNavbar';

export function SingleSirenPage() {
  const { sirenId } = useParams();
  const normalizedId = String(sirenId || 'SRN-01').toUpperCase();

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-canvas text-on-canvas">
      <SirenNavbar activeSlug={null} />

      <main className="flex-1 w-full px-gutter-md py-gutter-lg flex items-center justify-center">
        <article
          aria-label={`Mode Tunggal ${normalizedId}`}
          className="w-full max-w-lg p-gutter-lg rounded-tile bg-surface-standby border border-border-subtle flex flex-col items-center text-center gap-gutter-md"
        >
          <span className="px-gutter-sm py-0.5 rounded-sm bg-canvas font-mono text-mono-sm text-on-canvas">
            {normalizedId} · MODE TUNGGAL
          </span>

          <div className="w-20 h-20 rounded-pill bg-surface-active border-2 border-primary-blue flex items-center justify-center">
            <span
              className="material-symbols-outlined text-primary-blue text-3xl"
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              campaign
            </span>
          </div>

          <div>
            <h1 className="font-title text-title-lg text-on-canvas">
              Tiang Sirene {normalizedId}
            </h1>
            <p className="mt-1 font-body text-body-sm text-text-muted">
              Kerangka rute `/siren/:sirenId` siap untuk mode layar penuh 1 tiang pada `SRN-10`.
            </p>
          </div>

          <Link
            to="/"
            className="h-9 px-gutter-md rounded-pill bg-primary-blue text-on-primary-blue font-label text-label-md hover:opacity-90 transition-colors duration-state-change ease-state-change inline-flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              home
            </span>
            <span>Kembali ke Launcher DAS</span>
          </Link>
        </article>
      </main>
    </div>
  );
}
