'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Badge, Button, Card, ErrorText, Input } from '@/components/ui';
import { api, errorMessage } from '@/lib/client';
import {
  METHOD,
  POST_STATUS_LABELS,
  SECTION_HEALTH_LABELS,
  SECTION_TEST_LABELS,
} from '@/lib/method/rules';
import type { BrandTree, PostNode, SectionNode } from './types';

export function TrackingBoard({
  brand,
  idealInteraction,
}: {
  brand: BrandTree;
  idealInteraction: number;
}) {
  const [error, setError] = useState<string | null>(null);

  const sections = brand.pillars.flatMap((pillar) =>
    pillar.topics.flatMap((topic) =>
      topic.sections
        .filter((section) => section.selected)
        .map((section) => ({ section, pillarName: pillar.name })),
    ),
  );

  if (sections.length === 0) {
    return (
      <Card className="text-sm text-slate-400">
        Marca en producción hasta {METHOD.SELECTED_SECTIONS_PER_PILLAR} secciones por pilar para
        arrancar la fase de prueba.
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <ErrorText>{error}</ErrorText>
      <p className="text-sm text-slate-400">
        Interacción ideal de la cuenta: <strong>{idealInteraction}</strong>. Cada sección se prueba
        con {METHOD.TEST_POSTS_PER_SECTION} posts y se mide 24 h después de publicar.
      </p>
      {sections.map(({ section, pillarName }) => (
        <SectionTracking key={section.id} section={section} pillarName={pillarName} onError={setError} />
      ))}
    </div>
  );
}

function SectionTracking({
  section,
  pillarName,
  onError,
}: {
  section: SectionNode;
  pillarName: string;
  onError: (message: string | null) => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);

  const testPosts = section.posts.filter((post) => post.testIndex !== null);
  const testingDone = testPosts.length >= METHOD.TEST_POSTS_PER_SECTION;

  async function addPost() {
    setBusy(true);
    onError(null);
    try {
      await api(`/api/sections/${section.id}/posts`, {
        method: 'POST',
        body: JSON.stringify({
          title,
          format: section.format,
          template: section.template,
          isTest: !testingDone,
        }),
      });
      setTitle('');
      router.refresh();
    } catch (cause) {
      onError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-medium">{section.name}</h3>
          <p className="text-xs text-slate-500">
            {pillarName}
            {section.periodicity ? ` · ${section.periodicity}` : ''} ·{' '}
            {section.idealInteraction
              ? `ideal de sección ${Math.round(section.idealInteraction)}`
              : 'ideal de sección pendiente'}
          </p>
        </div>
        <div className="flex gap-2">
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

      <div className="space-y-2">
        {section.posts.map((post) => (
          <PostRow key={post.id} post={post} onError={onError} />
        ))}
        {section.posts.length === 0 && (
          <p className="text-xs text-slate-500">Sin posts registrados.</p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Input
          className="max-w-sm"
          placeholder={testingDone ? 'Nuevo post' : `Post de prueba ${testPosts.length + 1}`}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <Button onClick={() => void addPost()} disabled={busy || !title.trim()}>
          Añadir post
        </Button>
      </div>
    </Card>
  );
}

function PostRow({
  post,
  onError,
}: {
  post: PostNode;
  onError: (message: string | null) => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(post.status === null);
  const [busy, setBusy] = useState(false);
  const [adjustments, setAdjustments] = useState<string[]>([]);
  const [values, setValues] = useState({ likes: '', comments: '', shares: '', saves: '' });

  async function measure() {
    setBusy(true);
    onError(null);
    try {
      const payload = await api<{ adjustments: string[] }>(`/api/posts/${post.id}/measure`, {
        method: 'POST',
        body: JSON.stringify({
          likes: Number(values.likes || 0),
          comments: Number(values.comments || 0),
          shares: Number(values.shares || 0),
          saves: Number(values.saves || 0),
        }),
      });
      setAdjustments(payload.adjustments);
      setOpen(false);
      router.refresh();
    } catch (cause) {
      onError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-lg border border-slate-800 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm">
          {post.testIndex !== null && (
            <span className="mr-2 text-xs text-slate-500">Prueba {post.testIndex}</span>
          )}
          {post.title}
        </div>
        <div className="flex items-center gap-2">
          {post.status && (
            <Badge tone={post.status === 'NOT_MET' ? 'bad' : 'good'}>
              {POST_STATUS_LABELS[post.status]} · {post.interaction ?? 0}
            </Badge>
          )}
          <button
            type="button"
            className="text-xs text-slate-400 hover:text-slate-100"
            onClick={() => setOpen((value) => !value)}
          >
            {post.status ? 'Corregir' : 'Medir 24 h'}
          </button>
        </div>
      </div>

      {open && (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          {(['likes', 'comments', 'shares', 'saves'] as const).map((field) => (
            <div key={field}>
              <span className="mb-1 block text-[10px] uppercase text-slate-500">
                {{ likes: 'Likes', comments: 'Comentarios', shares: 'Compartidos', saves: 'Guardados' }[field]}
              </span>
              <Input
                className="w-28 py-1 text-xs"
                type="number"
                min={0}
                value={values[field]}
                onChange={(event) =>
                  setValues((current) => ({ ...current, [field]: event.target.value }))
                }
              />
            </div>
          ))}
          <Button className="px-3 py-1 text-xs" onClick={() => void measure()} disabled={busy}>
            Guardar medición
          </Button>
        </div>
      )}

      {adjustments.length > 0 && (
        <p className="mt-2 text-xs text-amber-400">
          No cumplió. Antes del siguiente post: {adjustments.join(' · ')}.
        </p>
      )}
    </div>
  );
}
