import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  getSirenTileById,
  initAndSeedSirenDb,
  toggleSirenTileOnline,
} from '../db/sirenDb';
import { useSirenAudio } from '../audio/useSirenAudio';
import { summarizeDasTileStates } from '../utils/sirenTileState';
import { ActivateSirenBanner } from '../components/ActivateSirenBanner';
import { AudioControlDock } from '../components/AudioControlDock';
import { SirenNavbar } from '../components/SirenNavbar';
import { SirenTileCard } from '../components/SirenTileCard';

export function SingleSirenPage() {
  const { sirenId } = useParams();
  const normalizedId = String(sirenId || 'SRN-01').toUpperCase();
  const [tile, setTile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showTtsCaptions, setShowTtsCaptions] = useState(true);
  const singleTileList = useMemo(() => (tile ? [tile] : []), [tile]);
  const audioState = useSirenAudio(singleTileList);
  const summary = useMemo(() => summarizeDasTileStates(singleTileList), [singleTileList]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    initAndSeedSirenDb()
      .then(() => getSirenTileById(normalizedId))
      .then((found) => {
        if (!active) return;
        setTile(found || null);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [normalizedId]);

  const handleToggleOnline = useCallback(async (id, nextOnline) => {
    const updated = await toggleSirenTileOnline(id, nextOnline);
    if (updated) {
      setTile(updated);
    }
  }, []);

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-canvas text-on-canvas">
      <SirenNavbar
        activeSlug={null}
        speakingCount={tile ? summary.speaking : null}
        totalCount={tile ? 1 : null}
      />

      <main className="flex-1 w-full px-gutter-md py-gutter-lg flex flex-col items-center justify-center gap-gutter-md">
        <div className="w-full max-w-2xl">
          <ActivateSirenBanner
            unlocked={audioState.unlocked}
            onActivate={audioState.unlockAndTest}
          />
        </div>

        {loading ? (
          <div className="font-body text-body-md text-text-muted">
            Memuat data sirene {normalizedId}...
          </div>
        ) : !tile ? (
          <div className="p-gutter-lg rounded-tile bg-surface-active border border-border-hairline text-center flex flex-col items-center gap-gutter-md">
            <h1 className="font-title text-title-lg text-on-canvas">
              Sirene {normalizedId} Tidak Ditemukan
            </h1>
            <Link
              to="/"
              className="h-9 px-gutter-md rounded-pill bg-primary-blue text-on-primary-blue font-label text-label-md inline-flex items-center gap-1.5"
            >
              Kembali ke Launcher DAS
            </Link>
          </div>
        ) : (
          <div className="w-full max-w-xl flex flex-col gap-gutter-md">
            <SirenTileCard
              tile={tile}
              showTtsCaptions={showTtsCaptions}
              onToggleOnline={handleToggleOnline}
            />
            <div className="flex justify-center">
              <Link
                to={`/${tile.das_id.toLowerCase()}`}
                className="h-9 px-gutter-md rounded-pill bg-surface-active border border-border-hairline text-on-canvas font-label text-label-md hover:border-primary-blue transition-colors duration-state-change ease-state-change inline-flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_back
                </span>
                <span>Kembali ke Grid {tile.das_id}</span>
              </Link>
            </div>
          </div>
        )}
      </main>

      <AudioControlDock
        leftLabel={tile ? `${tile.siren_id} · ${tile.nagari_name}` : normalizedId}
        audioState={audioState}
        onActivateOrToggleMute={
          audioState.unlocked ? audioState.toggleMute : audioState.unlockAndTest
        }
        onTestSiren={audioState.unlockAndTest}
        onStopAll={audioState.stopAll}
        showTtsCaptions={showTtsCaptions}
        onToggleTtsCaptions={() => setShowTtsCaptions((v) => !v)}
        backTo={tile ? `/${tile.das_id.toLowerCase()}` : '/'}
        backLabel={tile ? `Ruang ${tile.das_id}` : 'Launcher'}
      />
    </div>
  );
}
