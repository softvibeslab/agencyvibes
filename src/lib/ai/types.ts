import type { AiProviderId } from '@prisma/client';

export interface ProviderStatus {
  connected: boolean;
  /** Cuenta o endpoint con el que quedó autenticado. */
  account?: string;
  /** Por qué no está conectado, en lenguaje del usuario. */
  detail?: string;
}

export interface AskOptions {
  /** Continúa la conversación del método en lugar de abrir una nueva. */
  conversationId?: string | null;
  model?: string | null;
  signal?: AbortSignal;
}

export interface AskResult {
  text: string;
  /** Identificador para encadenar el siguiente turno en la misma conversación. */
  conversationId: string | null;
}

export interface AiProvider {
  id: AiProviderId;
  label: string;
  /** Cómo se autentica: importa para la UI de configuración. */
  authKind: 'bearer' | 'cli-oauth';
  configured(): boolean;
  status(): Promise<ProviderStatus>;
  ask(prompt: string, options?: AskOptions): Promise<AskResult>;
  /** Instrucciones de conexión cuando `status()` devuelve `connected: false`. */
  connectHint(): string;
}

export class AiProviderError extends Error {
  constructor(
    message: string,
    readonly provider: AiProviderId,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = 'AiProviderError';
  }
}
