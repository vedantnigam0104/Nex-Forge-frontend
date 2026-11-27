import { HEALTH_TIMEOUT_MS, buildApiUrl } from './apiConfig';

export interface HealthReport {
  backend: 'online' | 'offline';
  ollama: 'online' | 'offline';
  model: string | null;
  modelAvailable: boolean | null;
  latencyMs: number | null;
}

interface HealthResponse {
  backend?: string;
  ollama?: string;
  model?: string;
  modelAvailable?: boolean;
}

const OFFLINE: HealthReport = {
  backend: 'offline',
  ollama: 'offline',
  model: null,
  modelAvailable: null,
  latencyMs: null,
};

/** GET /api/health: asks the backend whether it and Ollama are reachable. */
export const checkHealth = async (): Promise<HealthReport> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);
  const startedAt = performance.now();

  try {
    const res = await fetch(buildApiUrl('/api/health'), { signal: controller.signal });
    if (!res.ok) return OFFLINE;

    const data = (await res.json()) as HealthResponse;
    return {
      backend: 'online',
      ollama: data.ollama === 'online' ? 'online' : 'offline',
      model: data.model ?? null,
      modelAvailable: data.modelAvailable ?? null,
      latencyMs: Math.round(performance.now() - startedAt),
    };
  } catch {
    return OFFLINE;
  } finally {
    clearTimeout(timer);
  }
};
