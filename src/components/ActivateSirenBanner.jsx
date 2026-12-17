export function ActivateSirenBanner({ unlocked, onActivate }) {
  if (unlocked) {
    return null;
  }

  return (
    <section
      role="region"
      aria-label="Inisialisasi Izin Audio Browser"
      className="w-full p-gutter-md rounded-tile bg-surface-active border-2 border-primary-blue flex flex-wrap items-center justify-between gap-gutter-md"
    >
      <div className="flex items-center gap-gutter-sm min-w-0">
        <div className="w-10 h-10 rounded-pill bg-primary-blue text-on-primary-blue flex items-center justify-center shrink-0">
          <span
            className="material-symbols-outlined text-title-lg"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            volume_up
          </span>
        </div>
        <div className="min-w-0">
          <h2 className="font-title text-title-md text-on-canvas">
            Izin Audio Browser Belum Diaktifkan
          </h2>
          <p className="font-body text-body-sm text-text-muted">
            Klik "Aktifkan Sirene" satu kali untuk membuka autoplay Web Audio API & TTS id-ID sekaligus menjalankan tes bunyi 1 detik.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onActivate}
        className="h-10 px-gutter-md rounded-pill bg-primary-blue text-on-primary-blue font-label text-label-lg hover:opacity-90 transition-colors duration-state-change ease-state-change inline-flex items-center gap-gutter-sm shrink-0"
      >
        <span
          className="material-symbols-outlined text-title-md"
          style={{ fontVariationSettings: "'FILL' 1" }}
          aria-hidden="true"
        >
          campaign
        </span>
        <span>Aktifkan Sirene</span>
      </button>
    </section>
  );
}
