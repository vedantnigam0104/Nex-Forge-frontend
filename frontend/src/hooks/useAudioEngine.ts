import { useCallback, useEffect, useState } from 'react';
import { getAudioEngineStatus, type AudioEngineStatus } from '@/services/documentApi';

/**
 * Whether the speech engine (Whisper) is running.
 * `status` is null while the first check is running or if it could not be made.
 */
export const useAudioEngine = () => {
  const [status, setStatus] = useState<AudioEngineStatus | null>(null);

  const refresh = useCallback(async () => {
    try {
      setStatus(await getAudioEngineStatus());
    } catch {
      setStatus(null);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { status, refresh };
};