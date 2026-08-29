import { spawn } from 'node:child_process';

export interface CliResult {
  code: number | null;
  stdout: string;
  stderr: string;
}

export async function runCli(
  command: string,
  args: string[],
  options: { timeoutMs?: number; signal?: AbortSignal } = {},
): Promise<CliResult> {
  const { timeoutMs = 300_000, signal } = options;

  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { env: process.env, signal });
    let stdout = '';
    let stderr = '';

    const timer = setTimeout(() => child.kill('SIGKILL'), timeoutMs);

    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
  });
}

export async function cliExists(command: string): Promise<boolean> {
  try {
    const { code } = await runCli(command, ['--version'], { timeoutMs: 15_000 });
    return code === 0;
  } catch {
    return false;
  }
}

/** Recorre eventos NDJSON tolerando líneas de log que no son JSON. */
export function parseNdjson(output: string): Record<string, unknown>[] {
  const events: Record<string, unknown>[] = [];
  for (const line of output.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('{')) continue;
    try {
      events.push(JSON.parse(trimmed) as Record<string, unknown>);
    } catch {
      // Línea parcial o log: la ignoramos a propósito.
    }
  }
  return events;
}
