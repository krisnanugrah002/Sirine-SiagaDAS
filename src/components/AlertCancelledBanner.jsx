export function AlertCancelledBanner({ banner, onDismiss }) {
  if (!banner) {
    return null;
  }

  return (
    <section
      role="status"
      aria-label="Pembatalan Peringatan Alarm Palsu"
      className="w-full p-gutter-md rounded-tile bg-surface-active border-2 border-primary-blue flex flex-wrap items-center justify-between gap-gutter-md"
    >
      <div className="flex items-start gap-gutter-sm min-w-0">
        <div className="w-9 h-9 rounded-pill bg-primary-blue text-on-primary-blue flex items-center justify-center shrink-0 mt-0.5">
          <span
            className="material-symbols-outlined text-title-md"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            notifications_off
          </span>
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-gutter-xs">
            <span className="px-1.5 py-0.5 rounded-sm bg-primary-blue text-on-primary-blue font-label text-label-sm uppercase">
              Dibatalkan · Alarm Palsu
            </span>
            {banner.alert_id !== null && banner.alert_id !== undefined && (
              <span className="font-mono text-mono-sm text-on-canvas tabular-nums">
                #{banner.alert_id}
              </span>
            )}
            {Array.isArray(banner.siren_ids) && banner.siren_ids.length > 0 && (
              <span className="font-mono text-mono-sm text-text-muted">
                ({banner.siren_ids.join(', ')})
              </span>
            )}
          </div>
          <p className="mt-1 font-body text-body-md text-on-canvas">
            {banner.message}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        className="h-8 px-gutter-md rounded-pill bg-surface-standby border border-border-subtle text-on-surface-standby font-label text-label-sm hover:border-primary-blue shrink-0"
      >
        Tutup
      </button>
    </section>
  );
}
