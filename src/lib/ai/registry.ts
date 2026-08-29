import { AiProviderId } from '@prisma/client';
import { claudeCodeProvider } from './claude-code';
import { codexProvider } from './codex';
import { hermesProvider } from './hermes';
import { getAiSettings } from './settings';
import { AiProviderError, type AiProvider, type AskOptions, type AskResult } from './types';

export const PROVIDERS: Record<AiProviderId, AiProvider> = {
  [AiProviderId.HERMES]: hermesProvider,
  [AiProviderId.CLAUDE_CODE]: claudeCodeProvider,
  [AiProviderId.CODEX]: codexProvider,
};

export const PROVIDER_ORDER: AiProviderId[] = [
  AiProviderId.HERMES,
  AiProviderId.CLAUDE_CODE,
  AiProviderId.CODEX,
];

export function getProvider(id: AiProviderId): AiProvider {
  return PROVIDERS[id];
}

export interface AskWithFallbackResult extends AskResult {
  provider: AiProviderId;
}

/**
 * Ejecuta un turno con el proveedor activo. El `conversationId` pertenece al
 * proveedor que lo emitió, así que al caer al fallback se abre un hilo nuevo:
 * el llamador debe persistir el proveedor devuelto junto con el id.
 */
export async function askActiveProvider(
  prompt: string,
  options: AskOptions & { providerId?: AiProviderId } = {},
): Promise<AskWithFallbackResult> {
  const settings = await getAiSettings();
  const primaryId = options.providerId ?? settings.activeProvider;
  const model = options.model ?? settings.model;

  const candidates: AiProviderId[] = [primaryId];
  if (settings.fallbackEnabled && !options.providerId) {
    candidates.push(...PROVIDER_ORDER.filter((id) => id !== primaryId));
  }

  const failures: string[] = [];
  for (const [index, id] of candidates.entries()) {
    const provider = getProvider(id);
    if (!provider.configured()) {
      failures.push(`${provider.label}: sin configurar`);
      continue;
    }
    try {
      const result = await provider.ask(prompt, {
        ...options,
        model,
        // El hilo solo es válido en el proveedor que lo creó.
        conversationId: index === 0 ? options.conversationId : null,
      });
      return { ...result, provider: id };
    } catch (error) {
      failures.push(`${provider.label}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  throw new AiProviderError(
    `Ningún proveedor de IA pudo responder. ${failures.join(' | ')}`,
    primaryId,
  );
}
