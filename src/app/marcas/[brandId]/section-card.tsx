'use client';

import { PostFormat } from '@prisma/client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Badge, Button, Input } from '@/components/ui';
import { api, errorMessage } from '@/lib/client';
import {
  FORMAT_LABELS,
  METHOD,
  SECTION_HEALTH_LABELS,
  SECTION_TEST_LABELS,
} from '@/lib/method/rules';
import type { SectionNode } from './types';

export function SectionCard({
  section,
  topicName,
  canSelectMore,
  onError,
}: {
  section: SectionNode;
  topicName: string;
  canSelectMore: boolean;
  onError: (message: string | null) => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  async function run(key: string, action: () => Promise<unknown>) {
    setBusy(key);
    onError(null);
    try {
      await action();
      router.refresh();
    } catch (cause) {
      onError(errorMessage(cause));
    } finally {
      setBusy(null);
    }
  }

  function patch(data: Record<string, unknown>) {
    return run('patch', () =>
      api(`/api/sections/${section.id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    );
  }

  const missingThemes = Math.max(0, METHOD.MIN_THEMES_PER_TOPIC - section.themes.length);

  return (
    <div className="space-y-3 rounded-lg border border-slate-800 p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium">{section.name}</p>
          <p className="text-xs text-slate-500">
            {topicName}
            {section.periodicity ? ` · ${section.periodicity}` : ' · sin periodicidad'}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Badge tone={section.selected ? 'info' : 'neutral'}>
            {section.selected ? 'En producción' : 'En banco'}
          </Badge>
          <Badge tone={section.testStatus === 'ACTIVE' ? 'good' : 'neutral'}>
            {SECTION_TEST_LABELS[section.testStatus]}
          </Badge>
          {section.health && (
            <Badge tone={section.health === 'STOPPED' ? 'bad' : 'warn'}>
              {SECTION_HEALTH_LABELS[section.health]}
            </Badge>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <select
          className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1"
          value={section.format ?? ''}
          onChange={(event) => void patch({ format: event.target.value || null })}
          disabled={busy !== null}
        >
          <option value="">Formato…</option>
          {Object.values(PostFormat).map((format) => (
            <option key={format} value={format}>
              {FORMAT_LABELS[format]}
            </option>
          ))}
        </select>
        <Input
          className="max-w-[200px] py-1 text-xs"
          placeholder="Plantilla"
          defaultValue={section.template ?? ''}
          onBlur={(event) => void patch({ template: event.target.value.trim() || null })}
        />
        <Button
          variant="ghost"
          className="px-2 py-1 text-xs"
          onClick={() => void patch({ selected: !section.selected })}
          disabled={busy !== null || (!section.selected && !canSelectMore)}
        >
          {section.selected ? 'Mandar al banco' : 'Poner en producción'}
        </Button>
        <Button
          variant="ghost"
          className="px-2 py-1 text-xs"
          onClick={() =>
            void run('themes', () =>
              api(`/api/sections/${section.id}/themes`, { method: 'POST' }),
            )
          }
          disabled={busy !== null}
        >
          {busy === 'themes' ? 'Generando…' : 'Fase 3 · 10 temas'}
        </Button>
      </div>

      <button
        type="button"
        className="text-xs text-slate-400 hover:text-slate-100"
        onClick={() => setOpen((value) => !value)}
      >
        {section.themes.length} temas
        {missingThemes > 0 ? ` · faltan ${missingThemes}` : ''} {open ? '▲' : '▼'}
      </button>

      {open && (
        <ul className="space-y-1 text-xs text-slate-400">
          {section.themes.map((theme) => (
            <li key={theme.id}>· {theme.title}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
