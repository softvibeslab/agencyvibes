'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Badge, Button, Card, ErrorText, Input } from '@/components/ui';
import { api, errorMessage } from '@/lib/client';
import { METHOD } from '@/lib/method/rules';
import { SectionCard } from './section-card';
import type { BrandTree, PillarNode, TopicNode } from './types';

export function StrategyBoard({ brand }: { brand: BrandTree }) {
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-5">
      <ErrorText>{error}</ErrorText>
      {brand.pillars.map((pillar) => (
        <PillarBoard key={pillar.id} pillar={pillar} onError={setError} />
      ))}
    </div>
  );
}

interface SectionSuggestion {
  topicId: string;
  topicName: string;
  name: string;
  description: string;
  periodicity: string;
}

function PillarBoard({
  pillar,
  onError,
}: {
  pillar: PillarNode;
  onError: (message: string | null) => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [seedTopicId, setSeedTopicId] = useState(pillar.topics[0]?.id ?? '');
  const [seedNames, setSeedNames] = useState('');
  const [suggestions, setSuggestions] = useState<SectionSuggestion[]>([]);
  const [chosen, setChosen] = useState<Set<number>>(new Set());

  const themeCount = pillar.topics.reduce((total, topic) => total + topic.themes.length, 0);
  const sections = pillar.topics.flatMap((topic) => topic.sections);
  const selectedCount = sections.filter((section) => section.selected).length;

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

  async function suggestSections() {
    setBusy('sections');
    onError(null);
    try {
      const payload = await api<{ suggestions: SectionSuggestion[] }>(
        `/api/pillars/${pillar.id}/sections/suggest`,
        {
          method: 'POST',
          body: JSON.stringify({
            seedTopicId,
            seedSectionNames: seedNames
              .split('\n')
              .map((line) => line.trim())
              .filter(Boolean),
          }),
        },
      );
      setSuggestions(payload.suggestions);
      setChosen(new Set(payload.suggestions.map((_item, index) => index)));
    } catch (cause) {
      onError(errorMessage(cause));
    } finally {
      setBusy(null);
    }
  }

  async function saveSections() {
    const byTopic = new Map<string, SectionSuggestion[]>();
    suggestions
      .filter((_item, index) => chosen.has(index))
      .forEach((suggestion) => {
        byTopic.set(suggestion.topicId, [...(byTopic.get(suggestion.topicId) ?? []), suggestion]);
      });

    await run('save-sections', async () => {
      for (const [topicId, items] of byTopic) {
        await api(`/api/topics/${topicId}/sections`, {
          method: 'POST',
          body: JSON.stringify({
            sections: items.map((item) => ({
              name: item.name,
              description: item.description,
              periodicity: item.periodicity,
            })),
          }),
        });
      }
      setSuggestions([]);
    });
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-medium">{pillar.name}</h2>
          <p className="text-xs text-slate-500">
            {pillar.topics.length} tópicos · {themeCount} temas · {sections.length} secciones ·{' '}
            {selectedCount}/{METHOD.SELECTED_SECTIONS_PER_PILLAR} en producción
          </p>
        </div>
        <Button
          variant="ghost"
          onClick={() =>
            void run('brainstorm', () =>
              api(`/api/pillars/${pillar.id}/brainstorm`, { method: 'POST' }),
            )
          }
          disabled={busy !== null}
        >
          {busy === 'brainstorm' ? 'Generando temas…' : 'Fase 2 · Generar temas'}
        </Button>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {pillar.topics.map((topic) => (
          <TopicColumn key={topic.id} topic={topic} onError={onError} />
        ))}
      </div>

      {themeCount > 0 && (
        <div className="space-y-3 rounded-lg border border-slate-800 p-4">
          <p className="text-sm font-medium">Fase 2 · Detectar secciones</p>
          <p className="text-xs text-slate-500">
            Escribe las secciones que tú ya viste en un tópico (una por línea). El agente busca las
            equivalentes en los otros tópicos. Recuerda: es sección solo si tiene varios temas y una
            periodicidad.
          </p>
          <div className="grid gap-2 md:grid-cols-2">
            <select
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              value={seedTopicId}
              onChange={(event) => setSeedTopicId(event.target.value)}
            >
              {pillar.topics.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.name}
                </option>
              ))}
            </select>
            <Input
              placeholder="Sección 1"
              value={seedNames}
              onChange={(event) => setSeedNames(event.target.value)}
            />
          </div>
          <Button
            variant="ghost"
            onClick={() => void suggestSections()}
            disabled={busy !== null || !seedNames.trim()}
          >
            {busy === 'sections' ? 'Buscando secciones…' : 'Sugerir secciones'}
          </Button>

          {suggestions.length > 0 && (
            <div className="space-y-2">
              {suggestions.map((suggestion, index) => (
                <label key={`${suggestion.topicId}-${index}`} className="flex gap-3 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 accent-violet-600"
                    checked={chosen.has(index)}
                    onChange={(event) =>
                      setChosen((current) => {
                        const next = new Set(current);
                        if (event.target.checked) next.add(index);
                        else next.delete(index);
                        return next;
                      })
                    }
                  />
                  <span>
                    <span className="font-medium">{suggestion.name}</span>{' '}
                    <span className="text-xs text-slate-500">
                      ({suggestion.topicName}
                      {suggestion.periodicity ? ` · ${suggestion.periodicity}` : ''})
                    </span>
                    <br />
                    <span className="text-xs text-slate-400">{suggestion.description}</span>
                  </span>
                </label>
              ))}
              <Button onClick={() => void saveSections()} disabled={busy !== null}>
                {busy === 'save-sections' ? 'Guardando…' : 'Guardar secciones elegidas'}
              </Button>
            </div>
          )}
        </div>
      )}

      {sections.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm font-medium">Secciones del pilar</p>
          <div className="grid gap-3 md:grid-cols-2">
            {pillar.topics.flatMap((topic) =>
              topic.sections.map((section) => (
                <SectionCard
                  key={section.id}
                  section={section}
                  topicName={topic.name}
                  canSelectMore={selectedCount < METHOD.SELECTED_SECTIONS_PER_PILLAR}
                  onError={onError}
                />
              )),
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

function TopicColumn({
  topic,
  onError,
}: {
  topic: TopicNode;
  onError: (message: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const missing = Math.max(0, METHOD.MIN_THEMES_PER_TOPIC - topic.themes.length);

  return (
    <div className="rounded-lg border border-slate-800 p-3">
      <button
        type="button"
        className="flex w-full items-center justify-between gap-2 text-left"
        onClick={() => {
          setOpen((value) => !value);
          onError(null);
        }}
      >
        <span className="text-sm font-medium">{topic.name}</span>
        <Badge tone={missing > 0 ? 'warn' : 'good'}>
          {topic.themes.length} temas
          {missing > 0 ? ` · faltan ${missing}` : ''}
        </Badge>
      </button>
      {open && (
        <ul className="mt-3 space-y-1 text-xs text-slate-400">
          {topic.themes.length === 0 && <li>Sin temas todavía.</li>}
          {topic.themes.map((theme) => (
            <li key={theme.id}>
              · {theme.title}
              {theme.sectionId ? <span className="ml-1 text-slate-600">(en sección)</span> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
