import { useCallback, useEffect, useState } from 'react';
import { checkHealth } from '@/services/healthService';
import type { HealthStatus } from '@/types';

const INITIAL: HealthStatus = {
  backend: 'checking',
  ollama: 'checking',
  model: null,
  modelAvailable: null,
  latencyMs: null,
  lastCheckedAt: 0,
};

export const useHealthCheck = (intervalMs?: number) => {
  const [health, setHealth] = useState<HealthStatus>(INITIAL);

  const recheck = useCallback(async () => {
    const report = await checkHealth();
    setHealth({ ...report, lastCheckedAt: Date.now() });
  }, []);

  useEffect(() => {
    void recheck();
    if (!intervalMs) return;
    const id = setInterval(() => void recheck(), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs, recheck]);

  return { health, recheck };
};
