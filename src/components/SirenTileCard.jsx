import { Link } from 'react-router-dom';
import {
  IDENTITY_COLOR_STYLES,
  resolveTileVisualState,
  TILE_STATE_META,
} from '../utils/sirenTileState';

export function SirenTileCard({
  tile,
  showTtsCaptions = true,
  onToggleOnline,
  onAckTile = null,
  isAcking = false,
  fullScreenLayout = false,
}) {
  const visualState = resolveTileVisualState(tile);
  const meta = TILE_STATE_META[visualState];
  const identityStyle =
    IDENTITY_COLOR_STYLES[tile.color_token] || IDENTITY_COLOR_STYLES['primary-blue'];

  const isCritical = visualState === 'AWAS' || visualState === 'SIAGA';
  const isSpeaking = isCritical && !tile.acked_locally;

  const assemblyList = Array.isArray(tile.assembly_points)
    ? tile.assembly_points
        .map((pt) => (typeof pt === 'string' ? pt : pt?.name || pt?.point_name || ''))
        .filter(Boolean)
    : [];

  return (
    <article
      data-siren-id={tile.siren_id}
      data-tile-state={visualState}
      className={`h-full flex flex-col justify-between rounded-tile transition-colors duration-state-change ease-state-change ${
        fullScreenLayout ? 'flex-1 min-h-[380px] p-gutter-lg' : 'min-h-[256px] p-gutter-md'
      } ${meta.cardClass}`}
    >
      {/* Top Row: ID + Zona + Status/Switch */}
      <header className="flex items-center justify-between gap-gutter-xs flex-wrap">
        <div className="flex items-center gap-gutter-xs min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-sm font-mono text-mono-sm tabular-nums ${
              isCritical ? 'bg-canvas text-on-canvas' : 'text-on-surface-standby'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-pill shrink-0 ${
                visualState === 'OFFLINE'
                  ? 'bg-text-muted'
                  : isCritical
                    ? meta.dotClass
                    : identityStyle.dot
              }`}
              aria-hidden="true"
            />
            <span>
              {tile.siren_id} · {tile.zone}
            </span>
          </span>

          {isCritical && (
            <span
              className={`px-1.5 py-0.5 rounded-sm font-label text-label-sm uppercase ${meta.badgeClass}`}
            >
              {meta.badgeLabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-gutter-xs shrink-0">
          {isSpeaking && (
            <span
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-pill font-label text-label-sm ${meta.badgeClass}`}
              aria-label="BERSUARA"
            >
              <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
                <span className="w-0.5 h-2 rounded-pill bg-current eq-bar" />
                <span className="w-0.5 h-3 rounded-pill bg-current eq-bar eq-bar-2" />
                <span className="w-0.5 h-1.5 rounded-pill bg-current eq-bar eq-bar-3" />
                <span className="w-0.5 h-2.5 rounded-pill bg-current eq-bar eq-bar-4" />
              </span>
            </span>
          )}

          {isCritical && tile.acked_locally && (
            <span className="px-1.5 py-0.5 rounded-sm bg-status-green text-on-status-green font-label text-label-sm uppercase">
              ACKED
            </span>
          )}

          <button
            type="button"
            role="switch"
            aria-checked={tile.is_online}
            onClick={() => onToggleOnline(tile.siren_id, !tile.is_online)}
            className={`h-7 px-gutter-sm rounded-pill font-label text-label-sm uppercase transition-colors duration-state-change ease-state-change ${
              tile.is_online
                ? 'bg-status-green text-on-status-green hover:opacity-90'
                : 'bg-siren-red text-pure-white hover:opacity-90'
            }`}
          >
            {tile.is_online ? 'ONLINE' : 'OFFLINE'}
          </button>
        </div>
      </header>

      {/* Center Avatar + Nagari Title */}
      <div className="flex flex-col items-center justify-center text-center my-gutter-xs">
        {isCritical ? (
          <div className={`p-1 rounded-pill border ${meta.ringBorderClass} mb-gutter-sm`}>
            <div className={`p-1 rounded-pill border ${meta.ringBorderClass}`}>
              <div
                className={`rounded-pill flex items-center justify-center ${
                  fullScreenLayout ? 'w-24 h-24' : 'w-16 h-16'
                } ${meta.circleBgClass}`}
              >
                <span
                  className={`material-symbols-outlined ${
                    fullScreenLayout ? 'text-4xl' : 'text-2xl'
                  } ${meta.circleIconClass}`}
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  campaign
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div
            className={`rounded-pill bg-surface-active border-2 flex items-center justify-center mb-gutter-sm ${
              fullScreenLayout ? 'w-24 h-24' : 'w-16 h-16'
            } ${
              visualState === 'OFFLINE' ? 'border-border-subtle' : identityStyle.border
            }`}
          >
            <span
              className={`material-symbols-outlined ${
                fullScreenLayout ? 'text-4xl' : 'text-2xl'
              } ${
                visualState === 'OFFLINE' ? 'text-text-muted' : identityStyle.text
              }`}
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              {visualState === 'OFFLINE' ? 'wifi_off' : 'campaign'}
            </span>
          </div>
        )}

        <h2
          className={`font-title text-on-surface-active leading-snug ${
            fullScreenLayout ? 'text-2xl' : 'text-title-md'
          }`}
        >
          {tile.nagari_name}
        </h2>
        <p
          className={`font-body text-text-muted tabular-nums mt-0.5 ${
            fullScreenLayout ? 'text-body-md' : 'text-body-sm'
          }`}
        >
          {isCritical && tile.active_alert_id
            ? `${meta.statusLine} · #${tile.active_alert_id}`
            : meta.statusLine}
        </p>
      </div>

      {/* Bottom Footer / TTS Strip */}
      <footer className="flex flex-col gap-gutter-xs">
        {isCritical && showTtsCaptions && (
          <div
            className={`tts-strip px-gutter-sm py-1.5 rounded-strip bg-canvas border flex items-baseline gap-1.5 ${meta.ttsBorderClass}`}
          >
            <span className={`font-label text-label-sm shrink-0 ${meta.ttsLabelClass}`}>
              TTS
            </span>
            <p className="font-body text-body-sm text-on-canvas leading-snug">
              {tile.active_message ||
                (visualState === 'AWAS'
                  ? 'Segera evakuasi ke titik kumpul aman terdekat.'
                  : 'Pantau aliran sungai dan bersiap evakuasi.')}
            </p>
          </div>
        )}

        {isCritical && assemblyList.length > 0 && (
          <p className="font-body text-body-sm text-on-canvas truncate">
            Titik Kumpul: {assemblyList.join(', ')}
          </p>
        )}

        {isCritical && tile.public_info_url && (
          <a
            href={tile.public_info_url}
            target="_blank"
            rel="noreferrer"
            className="font-label text-label-sm text-primary-blue hover:underline truncate"
          >
            Info Publik Warga: {tile.public_info_url}
          </a>
        )}

        <div className="flex items-center justify-between gap-gutter-xs pt-gutter-xs border-t border-border-hairline">
          <span className="font-body text-body-sm text-text-muted truncate">
            {isCritical ? tile.siren_name : 'Tidak ada siaran audio aktif.'}
          </span>
          <div className="flex items-center gap-gutter-xs shrink-0">
            {isCritical && !tile.acked_locally && tile.active_alert_id && onAckTile && (
              <button
                type="button"
                disabled={isAcking}
                onClick={() => onAckTile(tile)}
                className={`px-gutter-sm rounded-sm bg-status-green text-on-status-green font-label hover:opacity-90 disabled:opacity-60 transition-colors duration-state-change ease-state-change whitespace-nowrap ${
                  fullScreenLayout ? 'h-9 px-gutter-md text-label-md' : 'h-7 text-label-sm'
                }`}
              >
                {isAcking ? 'Mengirim ACK...' : 'Diterima/Matikan'}
              </button>
            )}
            {fullScreenLayout ? (
              <Link
                to={`/${tile.das_id.toLowerCase()}`}
                aria-label={`Kembali ke Grid ${tile.das_id}`}
                className="inline-flex items-center gap-1 h-9 px-gutter-md rounded-pill bg-canvas text-on-canvas font-label text-label-sm hover:text-primary-blue shrink-0"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  close_fullscreen
                </span>
                <span>Grid {tile.das_id}</span>
              </Link>
            ) : (
              <Link
                to={`/siren/${tile.siren_id}`}
                aria-label={`Buka mode tunggal ${tile.siren_id}`}
                className="inline-flex items-center justify-center w-7 h-7 rounded-pill bg-canvas text-on-canvas hover:text-primary-blue shrink-0"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  open_in_full
                </span>
              </Link>
            )}
          </div>
        </div>
      </footer>
    </article>
  );
}
