'use client';

import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Card, ErrorText, Input, Label } from '@/components/ui';

type ProviderId = 'HERMES' | 'CLAUDE_CODE' | 'CODEX';

interface ProviderStatus {
  id: ProviderId;
  label: string;
  authKind: 'bearer' | 'cli-oauth';
  hint: string;
  connected: boolean;
  account?: string;
  detail?: string;
}

interface Settings {
  activeProvider: ProviderId;
  model: string | null;
  fallbackEnabled: boolean;
}

export function AiSettingsPanel() {
  const [providers, setProviders] = useState<ProviderStatus[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState<ProviderId | null>(null);
  const [testResult, setTestResult] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statusResponse, settingsResponse] = await Promise.all([
        fetch('/api/settings/ai/status'),
        fetch('/api/settings/ai'),
      ]);
      if (!statusResponse.ok || !settingsResponse.ok) {
        throw new Error('No se pudo cargar la configuración.');
      }
      const status = (await statusResponse.json()) as { providers: ProviderStatus[] };
      setProviders(status.providers);
      setSettings((await settingsResponse.json()) as Settings);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(next: Settings) {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/settings/ai', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      });
      if (!response.ok) throw new Error(((await response.json()) as { error: string }).error);
      setSettings((await response.json()) as Settings);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setSaving(false);
    }
  }

  async function test(id: ProviderId) {
    setTesting(id);
    setTestResult((current) => ({ ...current, [id]: '' }));
    try {
      const response = await fetch('/api/settings/ai/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: id }),
      });
      const payload = (await response.json()) as { latencyMs?: number; error?: string };
      setTestResult((current) => ({
        ...current,
        [id]: response.ok ? `Respondió en ${payload.latencyMs} ms` : (payload.error ?? 'Falló'),
      }));
    } catch (cause) {
      setTestResult((current) => ({
        ...current,
        [id]: cause instanceof Error ? cause.message : String(cause),
      }));
    } finally {
      setTesting(null);
    }
  }

  if (loading) return <p className="text-sm text-slate-400">Cargando…</p>;

  return (
    <div className="space-y-6">
      <ErrorText>{error}</ErrorText>

      <div className="grid gap-4 md:grid-cols-3">
        {providers.map((provider) => (
          <Card key={provider.id} className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-medium">{provider.label}</h2>
                <p className="text-xs text-slate-500">
                  {provider.authKind === 'bearer' ? 'API HTTP con bearer key' : 'OAuth del CLI'}
                </p>
              </div>
              <Badge tone={provider.connected ? 'good' : 'bad'}>
                {provider.connected ? 'Conectado' : 'Desconectado'}
              </Badge>
            </div>

            <p className="text-xs text-slate-400">
              {provider.connected ? provider.account : (provider.detail ?? provider.hint)}
            </p>

            {!provider.connected && (
              <p className="rounded-lg bg-slate-800/60 p-3 text-xs text-slate-300">
                {provider.hint}
              </p>
            )}

            <div className="mt-auto flex items-center gap-2">
              <Button
                variant="ghost"
                onClick={() => void test(provider.id)}
                disabled={testing !== null}
              >
                {testing === provider.id ? 'Probando…' : 'Probar conexión'}
              </Button>
              {settings?.activeProvider !== provider.id && (
                <Button
                  onClick={() => settings && void save({ ...settings, activeProvider: provider.id })}
                  disabled={saving}
                >
                  Usar
                </Button>
              )}
              {settings?.activeProvider === provider.id && <Badge tone="info">Activo</Badge>}
            </div>

            {testResult[provider.id] && (
              <p className="text-xs text-slate-400">{testResult[provider.id]}</p>
            )}
          </Card>
        ))}
      </div>

      {settings && (
        <Card className="space-y-4">
          <div>
            <Label htmlFor="model">Modelo (opcional)</Label>
            <Input
              id="model"
              defaultValue={settings.model ?? ''}
              placeholder="Dejar vacío para usar el del proveedor"
              onBlur={(event) =>
                void save({ ...settings, model: event.target.value.trim() || null })
              }
            />
          </div>

          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-violet-600"
              checked={settings.fallbackEnabled}
              onChange={(event) =>
                void save({ ...settings, fallbackEnabled: event.target.checked })
              }
            />
            Si el proveedor activo falla, intentar con otro
          </label>
          <p className="text-xs text-slate-500">
            El fallback abre un hilo nuevo con el otro proveedor: la conversación del método no se
            puede transferir entre agentes.
          </p>

          <Button variant="ghost" onClick={() => void load()}>
            Refrescar estado
          </Button>
        </Card>
      )}
    </div>
  );
}
