'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, Card, ErrorText, Input, Label, Textarea } from '@/components/ui';
import { ORGANIC_QUESTIONS } from '@/lib/method/prompts';

const NETWORKS = ['Instagram', 'TikTok', 'YouTube', 'LinkedIn', 'X', 'Facebook'];

const STEPS = ['Identidad', 'Oferta y audiencia', 'Parte orgánica', 'Métrica base'] as const;

interface FormState {
  name: string;
  type: 'BUSINESS' | 'PERSONAL';
  niche: string;
  offer: string;
  audience: string;
  valueProp: string;
  networks: string[];
  organicAnswers: Record<string, string>;
  idealInteraction: string;
}

const INITIAL: FormState = {
  name: '',
  type: 'BUSINESS',
  niche: '',
  offer: '',
  audience: '',
  valueProp: '',
  networks: ['Instagram'],
  organicAnswers: {},
  idealInteraction: '',
};

export function NewBrandWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(INITIAL);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit() {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/brands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          niche: form.niche || null,
          offer: form.offer || null,
          audience: form.audience || null,
          valueProp: form.valueProp || null,
          idealInteraction: form.idealInteraction ? Number(form.idealInteraction) : null,
        }),
      });
      const payload = (await response.json()) as { brand?: { id: string }; error?: string };
      if (!response.ok || !payload.brand) throw new Error(payload.error ?? 'No se pudo crear');
      router.push(`/marcas/${payload.brand.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <ol className="flex flex-wrap gap-2 text-xs">
        {STEPS.map((label, index) => (
          <li
            key={label}
            className={
              index === step
                ? 'rounded-full bg-violet-600 px-3 py-1 text-white'
                : 'rounded-full bg-slate-800 px-3 py-1 text-slate-400'
            }
          >
            {index + 1}. {label}
          </li>
        ))}
      </ol>

      <Card className="space-y-4">
        {step === 0 && (
          <>
            <div>
              <Label htmlFor="name">Nombre de la marca</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(event) => update('name', event.target.value)}
                placeholder="Softvibes"
              />
            </div>
            <div>
              <Label htmlFor="type">Tipo</Label>
              <select
                id="type"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                value={form.type}
                onChange={(event) => update('type', event.target.value as FormState['type'])}
              >
                <option value="BUSINESS">Negocio</option>
                <option value="PERSONAL">Marca personal</option>
              </select>
            </div>
            <div>
              <Label htmlFor="niche">Nicho</Label>
              <Input
                id="niche"
                value={form.niche}
                onChange={(event) => update('niche', event.target.value)}
                placeholder="Automatización con IA para pymes"
              />
            </div>
            <div>
              <Label>Redes</Label>
              <div className="flex flex-wrap gap-2">
                {NETWORKS.map((network) => {
                  const active = form.networks.includes(network);
                  return (
                    <button
                      key={network}
                      type="button"
                      className={
                        active
                          ? 'rounded-full bg-violet-600 px-3 py-1 text-xs text-white'
                          : 'rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-400'
                      }
                      onClick={() =>
                        update(
                          'networks',
                          active
                            ? form.networks.filter((item) => item !== network)
                            : [...form.networks, network],
                        )
                      }
                    >
                      {network}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div>
              <Label htmlFor="offer">¿Qué vendes / qué ofreces?</Label>
              <Textarea
                id="offer"
                rows={3}
                value={form.offer}
                onChange={(event) => update('offer', event.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="audience">¿A quién le hablas?</Label>
              <Textarea
                id="audience"
                rows={3}
                value={form.audience}
                onChange={(event) => update('audience', event.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="valueProp">Propuesta de valor / diferenciador</Label>
              <Textarea
                id="valueProp"
                rows={3}
                value={form.valueProp}
                onChange={(event) => update('valueProp', event.target.value)}
              />
            </div>
          </>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <p className="text-sm text-slate-400">
              Contesta lo que puedas: el agente usará estas respuestas para no inventar pilares
              genéricos.
            </p>
            {ORGANIC_QUESTIONS.map((question, index) => (
              <div key={question}>
                <Label htmlFor={`organic-${index}`}>{question}</Label>
                <Textarea
                  id={`organic-${index}`}
                  rows={2}
                  value={form.organicAnswers[String(index)] ?? ''}
                  onChange={(event) =>
                    update('organicAnswers', {
                      ...form.organicAnswers,
                      [String(index)]: event.target.value,
                    })
                  }
                />
              </div>
            ))}
          </div>
        )}

        {step === 3 && (
          <div>
            <Label htmlFor="ideal">Interacción ideal de la cuenta</Label>
            <Input
              id="ideal"
              type="number"
              min={0}
              value={form.idealInteraction}
              onChange={(event) => update('idealInteraction', event.target.value)}
              placeholder="Ej. 320"
            />
            <p className="mt-2 text-xs text-slate-500">
              Media de likes + comentarios + compartidos + guardados de tus últimos posts, medidos a
              las 24 h. Es la vara contra la que se juzgan los 3 posts de prueba de cada sección.
              Puedes cambiarla después.
            </p>
          </div>
        )}

        <ErrorText>{error}</ErrorText>

        <div className="flex justify-between pt-2">
          <Button variant="ghost" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>
            Atrás
          </Button>
          {step < STEPS.length - 1 ? (
            <Button onClick={() => setStep((s) => s + 1)} disabled={step === 0 && !form.name.trim()}>
              Siguiente
            </Button>
          ) : (
            <Button onClick={() => void submit()} disabled={saving || !form.name.trim()}>
              {saving ? 'Creando…' : 'Crear marca'}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
