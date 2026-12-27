import { useState } from 'react';
import { Loader2, RefreshCw, Server, Cpu, CheckCircle2, XCircle, AudioLines } from 'lucide-react';
import { SettingsSection, SettingsRow } from '@/components/settings/SettingsSection';
import { Button } from '@/components/ui/Button';
import { useHealthCheck } from '@/hooks/useHealthCheck';
import { useAudioEngine } from '@/hooks/useAudioEngine';
import { getBackendLabel } from '@/services/apiConfig';
import type { ServiceState } from '@/types';
import { cn } from '@/lib/utils';
import { toast } from '@/store/toastStore';

const StatusBadge = ({ state, label }: { state: ServiceState; label?: string }) => {
  const map = {
    online: { icon: CheckCircle2, cls: 'text-green-400 bg-green-500/10 border-green-500/25', label: 'Online' },
    offline: { icon: XCircle, cls: 'text-red-400 bg-red-500/10 border-red-500/25', label: 'Offline' },
    checking: { icon: Loader2, cls: 'text-text-muted bg-surface-3 border-border-subtle', label: 'Checking…' },
  }[state];
  const Icon = map.icon;
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs', map.cls)}>
      <Icon size={11} className={state === 'checking' ? 'animate-spin' : ''} />
      {label ?? map.label}
    </span>
  );
};

export const SystemSettings = () => {
  const { health, recheck } = useHealthCheck();
  const { status: engine, refresh: refreshEngine } = useAudioEngine();
  const [checking, setChecking] = useState(false);

  const handleRecheck = async () => {
    setChecking(true);
    await Promise.all([recheck(), refreshEngine()]);
    setChecking(false);
    toast.info('Health check complete');
  };

  const model = health.model ?? 'configured on the backend';

  return (
    <SettingsSection title="System" description="Connection status of the backend services.">
      <div className="space-y-3 rounded-xl border border-border-subtle bg-surface-2 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Server size={16} className="shrink-0 text-text-muted" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-text-primary">Spring Boot backend</p>
              <p className="truncate text-xs text-text-muted">
                {getBackendLabel()}
                {health.latencyMs !== null && ` · ${health.latencyMs} ms`}
              </p>
            </div>
          </div>
          <StatusBadge state={health.backend} />
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-border-subtle pt-3">
          <div className="flex min-w-0 items-center gap-3">
            <Cpu size={16} className="shrink-0 text-text-muted" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-text-primary">Ollama runtime</p>
              <p className="truncate text-xs text-text-muted">Model: {model}</p>
            </div>
          </div>
          <StatusBadge state={health.ollama} />
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-border-subtle pt-3">
          <div className="flex min-w-0 items-center gap-3">
            <AudioLines size={16} className="shrink-0 text-text-muted" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-text-primary">Speech engine (Whisper)</p>
              <p className="truncate text-xs text-text-muted">
                {engine
                  ? engine.enabled
                    ? `Language: ${engine.language || 'auto'} · audio up to ${engine.maxFileMb} MB · video up to ${engine.maxVideoMb} MB`
                    : 'Turned off on the backend'
                  : 'Audio transcription for recordings'}
              </p>
            </div>
          </div>
          <StatusBadge
            state={engine === null ? 'checking' : engine.online ? 'online' : 'offline'}
            label={engine && !engine.enabled ? 'Disabled' : undefined}
          />
        </div>
      </div>

      <SettingsRow label="Re-check connection" hint="Ask the backend for its current status">
        <Button variant="secondary" onClick={handleRecheck} disabled={checking}>
          <RefreshCw size={14} className={checking ? 'animate-spin' : ''} />
          {checking ? 'Checking…' : 'Run health check'}
        </Button>
      </SettingsRow>

      {health.backend === 'offline' && (
        <p className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-300/90">
          The backend is not reachable. Start it with <code>./mvnw spring-boot:run</code> in the
          backend folder (it listens on port 8081).
        </p>
      )}
      {health.backend === 'online' && health.ollama === 'offline' && (
        <p className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-300/90">
          The backend is running but cannot reach Ollama. Start it with <code>ollama serve</code>.
        </p>
      )}
      {health.backend === 'online' && engine && engine.enabled && !engine.online && (
        <p className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-300/90">
          The speech engine is not running, so recordings cannot be transcribed. Start{' '}
          <code>whisper-server</code> (see the Whisper setup guide). PDFs are not affected.
        </p>
      )}
      {health.ollama === 'online' && health.modelAvailable === false && (
        <p className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-300/90">
          Ollama is running but the model has not been downloaded. Run{' '}
          <code>ollama pull {health.model}</code>.
        </p>
      )}
    </SettingsSection>
  );
};