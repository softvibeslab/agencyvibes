import { NewBrandWizard } from './wizard';

export default function NewBrandPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Fase 0 · Contexto</h1>
        <p className="mt-1 text-sm text-slate-400">
          Este contexto se convierte en el briefing que abre la conversación con el agente. Las
          preguntas de la parte orgánica son las del método: contéstalas tú, no la IA.
        </p>
      </div>
      <NewBrandWizard />
    </div>
  );
}
