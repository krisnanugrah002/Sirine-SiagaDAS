import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DAS_CATALOG, resolveDasBySlug } from '../config/env';
import {
  getSirenTilesByDas,
  initAndSeedSirenDb,
  toggleSirenTileOnline,
} from '../db/sirenDb';
import { useSirenAudio } from '../audio/useSirenAudio';
import { summarizeDasTileStates } from '../utils/sirenTileState';
import { ActivateSirenBanner } from '../components/ActivateSirenBanner';
import { AudioControlDock } from '../components/AudioControlDock';
import { SirenNavbar } from '../components/SirenNavbar';
import { SirenStatusBar } from '../components/SirenStatusBar';
import { SirenTileCard } from '../components/SirenTileCard';

export function DasRoomPage({ dasSlug }) {
  const das = resolveDasBySlug(dasSlug);
  const [tiles, setTiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState('');
  const [showTtsCaptions, setShowTtsCaptions] = useState(true);
  const audioState = useSirenAudio(tiles);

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

  const summary = useMemo(() => summarizeDasTileStates(tiles), [tiles]);
  const onlineCount = summary.total - summary.offline;

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-canvas text-on-canvas">
      <SirenNavbar
        activeSlug={das.slug}
        speakingCount={summary.speaking}
        totalCount={summary.total}
      />

      <main className="flex-1 w-full px-gutter-md py-gutter-grid flex flex-col gap-gutter-grid">
        <ActivateSirenBanner
          unlocked={audioState.unlocked}
          onActivate={audioState.unlockAndTest}
        />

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

        <SirenStatusBar summary={summary} />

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
            {tiles.map((tile) => (
              <SirenTileCard
                key={tile.siren_id}
                tile={tile}
                showTtsCaptions={showTtsCaptions}
                onToggleOnline={handleToggleOnline}
              />
            ))}
          </section>
        )}
      </main>

      <AudioControlDock
        leftLabel={`${das.label} · ${onlineCount}/${summary.total} Online`}
        audioState={audioState}
        onActivateOrToggleMute={
          audioState.unlocked ? audioState.toggleMute : audioState.unlockAndTest
        }
        onTestSiren={audioState.unlockAndTest}
        onStopAll={audioState.stopAll}
        showTtsCaptions={showTtsCaptions}
        onToggleTtsCaptions={() => setShowTtsCaptions((v) => !v)}
        backTo="/"
        backLabel="Launcher"
      />
    </div>
  );
}
