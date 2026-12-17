import { useEffect, useState } from 'react';
import { sirenAudioController } from '../audio/sirenAudioController';

export function useSirenAudio(tiles) {
  const [audioState, setAudioState] = useState(() =>
    sirenAudioController.getSnapshot()
  );

  useEffect(() => {
    return sirenAudioController.subscribe(setAudioState);
  }, []);

  useEffect(() => {
    sirenAudioController.syncTiles(tiles || []);
  }, [tiles]);

  return {
    ...audioState,
    unlockAndTest: () => sirenAudioController.unlockAndTest(),
    toggleMute: () => sirenAudioController.setMuted(!audioState.muted),
    stopAll: () => sirenAudioController.stopAll(),
  };
}
