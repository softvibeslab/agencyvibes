import { AiProviderId } from '@prisma/client';
import { AiProviderError, type AiProvider, type AskOptions, type AskResult } from './types';

interface HermesResponse {
  id?: string;
  status?: string;
  error?: { message?: string };
  output?: Array<{
    type: string;
    role?: string;
    content?: Array<{ type: string; text?: string }>;
  }>;
}

function config() {
  return {
    baseUrl: (process.env.HERMES_BASE_URL ?? '').replace(/\/$/, ''),
    apiKey: process.env.HERMES_API_KEY ?? '',
    model: process.env.HERMES_MODEL || 'hermes-agent',
  };
}

/**
 * Hermes Agent expone un servidor OpenAI-compatible. Usamos `/v1/responses`
 * porque guarda el hilo del lado del servidor via `previous_response_id`, que es
 * lo que el método necesita para mantener todos los prompts en la misma conversación.
 */
export const hermesProvider: AiProvider = {
  id: AiProviderId.HERMES,
  label: 'Hermes Agent',
  authKind: 'bearer',

  configured() {
    const { baseUrl, apiKey } = config();
    return Boolean(baseUrl && apiKey);
  },

  connectHint() {
    return 'Habilita el servidor en ~/.hermes/.env con API_SERVER_ENABLED=true y API_SERVER_KEY, corre `hermes gateway`, y define HERMES_BASE_URL y HERMES_API_KEY.';
  },

  async status() {
    const { baseUrl, apiKey, model } = config();
    if (!baseUrl || !apiKey) {
      return { connected: false, detail: 'Falta HERMES_BASE_URL o HERMES_API_KEY.' };
    }
    try {
      const response = await fetch(`${baseUrl}/models`, {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) {
        return { connected: false, detail: `El servidor respondió ${response.status}.` };
      }
      return { connected: true, account: `${baseUrl} · ${model}` };
    } catch (error) {
      return { connected: false, detail: `No se pudo alcanzar ${baseUrl}: ${describe(error)}` };
    }
  },

  async ask(prompt: string, options: AskOptions = {}): Promise<AskResult> {
    const { baseUrl, apiKey, model } = config();
    if (!baseUrl || !apiKey) {
      throw new AiProviderError('Hermes no está configurado.', AiProviderId.HERMES);
    }

    const response = await fetch(`${baseUrl}/responses`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: options.model || model,
        input: prompt,
        store: true,
        previous_response_id: options.conversationId ?? undefined,
      }),
      signal: options.signal ?? AbortSignal.timeout(300_000),
    });

    if (!response.ok) {
      throw new AiProviderError(
        `Hermes respondió ${response.status}: ${await response.text()}`,
        AiProviderId.HERMES,
      );
    }

    const payload = (await response.json()) as HermesResponse;
    if (payload.error?.message) {
      throw new AiProviderError(payload.error.message, AiProviderId.HERMES);
    }

    return { text: extractText(payload), conversationId: payload.id ?? null };
  },
};

function extractText(payload: HermesResponse): string {
  const parts: string[] = [];
  for (const item of payload.output ?? []) {
    if (item.type !== 'message') continue;
    for (const chunk of item.content ?? []) {
      if (chunk.text) parts.push(chunk.text);
    }
  }
  return parts.join('\n').trim();
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
