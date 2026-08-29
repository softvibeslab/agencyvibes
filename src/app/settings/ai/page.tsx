import { AiSettingsPanel } from './panel';

export const dynamic = 'force-dynamic';

export default function AiSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Configuración de IA</h1>
        <p className="mt-1 text-sm text-slate-400">
          Elige qué agente ejecuta los prompts del método. Hermes se conecta por HTTP; Claude Code
          y Codex reutilizan el OAuth que hiciste con sus CLIs en este servidor.
        </p>
      </div>
      <AiSettingsPanel />
    </div>
  );
}
