import { AiProviderId } from '@prisma/client';
import { cliExists, runCli } from './cli';
import { AiProviderError, type AiProvider, type AskOptions, type AskResult } from './types';

function binary(): string {
  return process.env.CLAUDE_CLI_PATH || 'claude';
}

interface ClaudeJsonResult {
  session_id?: string;
  result?: string;
  is_error?: boolean;
  subtype?: string;
}

/**
 * Claude Code en modo headless (`-p`). El OAuth lo hace el propio CLI con
 * `claude /login` y las credenciales viven en ~/.claude; no hay forma de
 * delegar ese login desde la web, así que la conexión es de la agencia entera.
 */
export const claudeCodeProvider: AiProvider = {
  id: AiProviderId.CLAUDE_CODE,
  label: 'Claude Code',
  authKind: 'cli-oauth',

  configured() {
    return true;
  },

  connectHint() {
    return 'En el servidor corre `claude` y usa /login para autorizar con tu cuenta Claude Pro/Max. Las credenciales quedan en ~/.claude y el dashboard las reutiliza.';
  },

  async status() {
    const command = binary();
    if (!(await cliExists(command))) {
      return { connected: false, detail: `No se encontró el CLI "${command}".` };
    }
    try {
      const { code, stdout, stderr } = await runCli(
        command,
        ['-p', 'ok', '--output-format', 'json'],
        { timeoutMs: 60_000 },
      );
      if (code !== 0) {
        return { connected: false, detail: firstLine(stderr || stdout) || 'Falta iniciar sesión.' };
      }
      return { connected: true, account: 'Sesión OAuth local (~/.claude)' };
    } catch (error) {
      return { connected: false, detail: describe(error) };
    }
  },

  async ask(prompt: string, options: AskOptions = {}): Promise<AskResult> {
    const args = ['-p', prompt, '--output-format', 'json'];
    if (options.conversationId) args.push('--resume', options.conversationId);
    if (options.model) args.push('--model', options.model);

    const { code, stdout, stderr } = await runCli(binary(), args, { signal: options.signal });
    if (code !== 0) {
      throw new AiProviderError(
        `Claude Code falló (${code}): ${firstLine(stderr || stdout)}`,
        AiProviderId.CLAUDE_CODE,
      );
    }

    let payload: ClaudeJsonResult;
    try {
      payload = JSON.parse(stdout) as ClaudeJsonResult;
    } catch {
      return { text: stdout.trim(), conversationId: options.conversationId ?? null };
    }

    if (payload.is_error) {
      throw new AiProviderError(
        payload.result || payload.subtype || 'Error desconocido.',
        AiProviderId.CLAUDE_CODE,
      );
    }

    return {
      text: (payload.result ?? '').trim(),
      conversationId: payload.session_id ?? options.conversationId ?? null,
    };
  },
};

function firstLine(text: string): string {
  return text.trim().split('\n')[0] ?? '';
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
