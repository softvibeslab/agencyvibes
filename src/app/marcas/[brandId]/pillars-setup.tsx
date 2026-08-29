'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, Card, ErrorText, Input, Label, Textarea } from '@/components/ui';
import { api, errorMessage } from '@/lib/client';
import { METHOD } from '@/lib/method/rules';
import type { BrandTree } from './types';

interface DraftTopic {
  name: string;
  description: string;
}
interface DraftPillar {
  name: string;
  description: string;
  topics: DraftTopic[];
}

function emptyDraft(): DraftPillar[] {
  return Array.from({ length: METHOD.PILLARS_PER_BRAND }, () => ({
    name: '',
    description: '',
    topics: Array.from({ length: METHOD.TOPICS_PER_PILLAR }, () => ({
      name: '',
      description: '',
    })),
  }));
}

/** Fase 1: la IA propone 4x4, el usuario edita y aprueba antes de persistir. */
export function PillarsSetup({ brand }: { brand: BrandTree }) {
  const router = useRouter();
  const [draft, setDraft] = useState<DraftPillar[]>(emptyDraft);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'suggest' | 'save' | null>(null);

  async function suggest() {
    setBusy('suggest');
    setError(null);
    try {
      const payload = await api<{ pillars: DraftPillar[] }>(
        `/api/brands/${brand.id}/pillars/suggest`,
        { method: 'POST' },
      );
      setDraft(
        Array.from({ length: METHOD.PILLARS_PER_BRAND }, (_unused, index) => {
          const pillar = payload.pillars[index];
          const fallback = emptyDraft()[index];
          if (!pillar) return fallback;
          return {
            name: pillar.name ?? '',
            description: pillar.description ?? '',
            topics: Array.from({ length: METHOD.TOPICS_PER_PILLAR }, (_item, topicIndex) => ({
              name: pillar.topics?.[topicIndex]?.name ?? '',
              description: pillar.topics?.[topicIndex]?.description ?? '',
            })),
          };
        }),
      );
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    setBusy('save');
    setError(null);
    try {
      await api(`/api/brands/${brand.id}/pillars`, {
        method: 'PUT',
        body: JSON.stringify({ pillars: draft }),
      });
      router.refresh();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(null);
    }
  }

  function updatePillar(index: number, patch: Partial<DraftPillar>) {
    setDraft((current) =>
      current.map((pillar, position) => (position === index ? { ...pillar, ...patch } : pillar)),
    );
  }

  function updateTopic(pillarIndex: number, topicIndex: number, patch: Partial<DraftTopic>) {
    setDraft((current) =>
      current.map((pillar, position) =>
        position === pillarIndex
          ? {
              ...pillar,
              topics: pillar.topics.map((topic, item) =>
                item === topicIndex ? { ...topic, ...patch } : topic,
              ),
            }
          : pillar,
      ),
    );
  }

  const complete = draft.every(
    (pillar) => pillar.name.trim() && pillar.topics.every((topic) => topic.name.trim()),
  );

  return (
    <div className="space-y-5">
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-medium">Fase 1 · Pilares y tópicos</h2>
          <p className="text-sm text-slate-400">
            El método exige {METHOD.PILLARS_PER_BRAND} pilares con {METHOD.TOPICS_PER_PILLAR}{' '}
            tópicos cada uno. Pide la propuesta al agente y ajústala a mano.
          </p>
        </div>
        <Button onClick={() => void suggest()} disabled={busy !== null}>
          {busy === 'suggest' ? 'Consultando al agente…' : 'Sugerir con IA'}
        </Button>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {draft.map((pillar, pillarIndex) => (
          <Card key={pillarIndex} className="space-y-3">
            <div>
              <Label htmlFor={`pillar-${pillarIndex}`}>Pilar {pillarIndex + 1}</Label>
              <Input
                id={`pillar-${pillarIndex}`}
                value={pillar.name}
                onChange={(event) => updatePillar(pillarIndex, { name: event.target.value })}
              />
            </div>
            <Textarea
              rows={2}
              placeholder="Descripción del pilar"
              value={pillar.description}
              onChange={(event) => updatePillar(pillarIndex, { description: event.target.value })}
            />
            <div className="space-y-2">
              {pillar.topics.map((topic, topicIndex) => (
                <Input
                  key={topicIndex}
                  placeholder={`Tópico ${topicIndex + 1}`}
                  value={topic.name}
                  onChange={(event) =>
                    updateTopic(pillarIndex, topicIndex, { name: event.target.value })
                  }
                />
              ))}
            </div>
          </Card>
        ))}
      </div>

      <ErrorText>{error}</ErrorText>

      <Button onClick={() => void save()} disabled={!complete || busy !== null}>
        {busy === 'save' ? 'Guardando…' : 'Guardar pilares y continuar'}
      </Button>
    </div>
  );
}
