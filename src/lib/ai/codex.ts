import { AiProviderId } from '@prisma/client';
import { cliExists, parseNdjson, runCli } from './cli';
import { AiProviderError, type AiProvider, type AskOptions, type AskResult } from './types';

function binary(): string {
  return process.env.CODEX_CLI_PATH || 'codex';
}

/**
 * Codex CLI en modo no interactivo (`codex exec`). Reutiliza el login OAuth de
 * ChatGPT guardado en ~/.codex por `codex login`.
 */
export const codexProvider: AiProvider = {
  id: AiProviderId.CODEX,
  label: 'Codex',
  authKind: 'cli-oauth',

  configured() {
    return true;
  },

  connectHint() {
    return 'En el servidor corre `codex login` y autoriza con tu cuenta ChatGPT Plus/Pro. Las credenciales quedan en ~/.codex y el dashboard las reutiliza.';
  },

  async status() {
    const command = binary();
    if (!(await cliExists(command))) {
      return { connected: false, detail: `No se encontró el CLI "${command}".` };
    }
    try {
      // `codex login status` sale con 0 solo si hay credenciales guardadas.
      const { code, stdout, stderr } = await runCli(command, ['login', 'status'], {
        timeoutMs: 30_000,
      });
      if (code !== 0) {
        return { connected: false, detail: firstLine(stderr || stdout) || 'Sin sesión iniciada.' };
      }
      return { connected: true, account: firstLine(stdout) || 'Sesión OAuth local (~/.codex)' };
    } catch (error) {
      return { connected: false, detail: describe(error) };
    }
  },

  async ask(prompt: string, options: AskOptions = {}): Promise<AskResult> {
    const args = ['exec', '--json', '--sandbox', 'read-only', '--skip-git-repo-check'];
    if (options.model) args.push('--model', options.model);
    if (options.conversationId) args.push('resume', options.conversationId);
    args.push(prompt);

    const { code, stdout, stderr } = await runCli(binary(), args, { signal: options.signal });
    if (code !== 0) {
      throw new AiProviderError(
        `Codex falló (${code}): ${firstLine(stderr || stdout)}`,
        AiProviderId.CODEX,
      );
    }

    const events = parseNdjson(stdout);
    return {
      text: lastAgentMessage(events) || stdout.trim(),
      conversationId: sessionId(events) ?? options.conversationId ?? null,
    };
  },
};

function lastAgentMessage(events: Record<string, unknown>[]): string {
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const event = events[index];
    const message = readPath(event, ['msg', 'message']) ?? readPath(event, ['message']);
    const type = readPath(event, ['msg', 'type']) ?? readPath(event, ['type']);
    if (typeof message === 'string' && typeof type === 'string' && type.includes('agent_message')) {
      return message.trim();
    }
  }
  return '';
}

function sessionId(events: Record<string, unknown>[]): string | null {
  for (const event of events) {
    const id =
      readPath(event, ['msg', 'session_id']) ??
      readPath(event, ['session_id']) ??
      readPath(event, ['thread_id']);
    if (typeof id === 'string') return id;
  }
  return null;
}

function readPath(source: Record<string, unknown>, path: string[]): unknown {
  let current: unknown = source;
  for (const key of path) {
    if (typeof current !== 'object' || current === null) return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

function firstLine(text: string): string {
  return text.trim().split('\n')[0] ?? '';
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
