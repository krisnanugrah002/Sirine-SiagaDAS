export function SirenStatusBar({
  summary,
  lastHeartbeat = null,
  operatorName = '',
  onOperatorNameChange = null,
  pendingAcksCount = 0,
  onFlushPendingAcks = null,
}) {
  return (
    <section
      aria-label="Legenda Status Sirene"
      className="w-full px-gutter-md py-gutter-sm rounded-tile bg-surface-active border border-border-hairline flex flex-wrap items-center justify-between gap-gutter-sm"
    >
      <div className="flex flex-wrap items-center gap-gutter-sm">
        <span className="inline-flex items-center gap-1.5 px-gutter-sm py-0.5 rounded-sm bg-surface-standby border border-border-subtle font-label text-label-sm text-on-surface-standby tabular-nums">
          <span className="w-2 h-2 rounded-pill bg-status-green" aria-hidden="true" />
          <span>STANDBY: {summary.standby}</span>
        </span>

        <span className="inline-flex items-center gap-1.5 px-gutter-sm py-0.5 rounded-sm bg-status-amber font-label text-label-sm text-on-status-amber tabular-nums">
          <span>SIAGA: {summary.siaga}</span>
        </span>

        <span className="inline-flex items-center gap-1.5 px-gutter-sm py-0.5 rounded-sm bg-siren-red font-label text-label-sm text-pure-white tabular-nums">
          <span>AWAS: {summary.awas}</span>
        </span>

        <span className="inline-flex items-center gap-1.5 px-gutter-sm py-0.5 rounded-sm bg-canvas border border-border-hairline font-label text-label-sm text-text-muted tabular-nums">
          <span>OFFLINE: {summary.offline}</span>
        </span>

        {pendingAcksCount > 0 && (
          <button
            type="button"
            onClick={onFlushPendingAcks || undefined}
            className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-sm bg-status-amber font-label text-label-sm text-on-status-amber tabular-nums hover:opacity-90"
          >
            <span>Antrean ACK: {pendingAcksCount}</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-gutter-sm">
        {onOperatorNameChange && (
          <label className="inline-flex items-center gap-1.5 font-body text-body-sm text-text-muted">
            <span>Petugas:</span>
            <input
              type="text"
              value={operatorName}
              onChange={(e) => onOperatorNameChange(e.target.value)}
              placeholder="Otomatis per Nagari"
              className="h-7 w-40 px-gutter-sm rounded-sm border border-border-subtle bg-canvas font-body text-body-sm text-on-canvas placeholder:text-text-muted focus:outline-none focus:border-primary-blue"
            />
          </label>
        )}

        {lastHeartbeat && (
          <span className="font-mono text-mono-sm text-text-muted tabular-nums">
            Heartbeat {lastHeartbeat.timeLabel} · {lastHeartbeat.transport.toUpperCase()} ({lastHeartbeat.count} online)
          </span>
        )}

        <span className="font-body text-body-sm text-text-muted tabular-nums">
          Total {summary.total} unit sirine nagari
        </span>
      </div>
    </section>
  );
}
