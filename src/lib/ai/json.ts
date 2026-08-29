import type { z } from 'zod';
import { AiProviderError } from './types';
import type { AiProviderId } from '@prisma/client';

/** Recorta bloques ```json y texto alrededor del objeto que devuelve el modelo. */
export function extractJson(text: string): unknown {
  const withoutFence = text
    .replace(/^\s*```(?:json)?/i, '')
    .replace(/```\s*$/, '')
    .trim();

  const start = withoutFence.indexOf('{');
  const end = withoutFence.lastIndexOf('}');
  const candidate = start >= 0 && end > start ? withoutFence.slice(start, end + 1) : withoutFence;

  return JSON.parse(candidate);
}

export function parseAiJson<T>(text: string, schema: z.ZodType<T>, provider: AiProviderId): T {
  let raw: unknown;
  try {
    raw = extractJson(text);
  } catch {
    throw new AiProviderError(
      `La respuesta no era JSON válido: ${text.slice(0, 300)}`,
      provider,
    );
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new AiProviderError(
      `El JSON no cumple el formato esperado: ${parsed.error.issues
        .map((issue) => `${issue.path.join('.')} ${issue.message}`)
        .join('; ')}`,
      provider,
    );
  }
  return parsed.data;
}
