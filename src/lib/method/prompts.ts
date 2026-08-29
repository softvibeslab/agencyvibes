import type { Brand } from '@prisma/client';

/**
 * Prompts del "Método Definitivo Para Crear Contenido", transcritos del PDF.
 * El método exige que todos corran sobre la misma conversación, en orden.
 */

export const MASTER_PROMPT = `Soy un consultor de estrategia de contenido y desde ahora eres mi ayudante.

Mi método de estrategia de contenido se basa en crearles a las marcas: pilares, tópicos y temas.

Te explico, un pilar es una categoría grande de contenido, por ejemplo, si soy una agencia de marketing, sería "Estrategia".

Un tópico son subcategorías dentro de ese pilar, en los que se pueda dividir el pilar. Por ejemplo, en el pilar "Estrategia" para una agencia, los tópicos pueden ser: "crecimiento en Instagram", "Planeación", "Análisis de Estrategias", "Consejos rápidos de estrategia"

Y un tema es una idea de post de cada tópico para poderlo llevar a distintas redes sociales.

Siempre deben ser 4 pilares, cada pilar debe tener 4 tópicos, y cada tópico debe tener al menos 10 temas.

Confírmame con un "ok" si todo está entendido.`;

/** Contexto de la marca que se añade al Prompt Maestro antes de pedir pilares. */
export function brandBriefing(brand: {
  name: string;
  type: Brand['type'];
  niche?: string | null;
  offer?: string | null;
  audience?: string | null;
  valueProp?: string | null;
  networks?: string[];
  organicAnswers?: unknown;
}): string {
  const lines = [
    `Marca: ${brand.name}`,
    `Tipo: ${brand.type === 'PERSONAL' ? 'marca personal' : 'negocio'}`,
    brand.niche && `Nicho: ${brand.niche}`,
    brand.offer && `Oferta: ${brand.offer}`,
    brand.audience && `Audiencia: ${brand.audience}`,
    brand.valueProp && `Propuesta de valor: ${brand.valueProp}`,
    brand.networks?.length && `Redes: ${brand.networks.join(', ')}`,
  ].filter(Boolean);

  const answers = organicAnswersToText(brand.organicAnswers);
  if (answers) lines.push('', 'Respuestas a las preguntas de exploración:', answers);

  return lines.join('\n');
}

export const ORGANIC_QUESTIONS = [
  '¿En qué 4 grandes áreas dividiría todo el conocimiento que tengo o la pasión que tengo?',
  'Si todo mi conocimiento actual sería la suma de 4 actividades, ¿qué actividades serían?',
  'Si tuviera que comenzar desde cero mi conocimiento y tuviese que recuperarlo, ¿cuáles serían las 4 áreas que estudiaría para lograrlo?',
  'Si alguien me pidiera un consejo sobre los temas que debería leer para tener el mismo conocimiento que tengo, ¿cuáles serían?',
  'Si tuviera que dividir mi pasión central en 4 pasiones por separado, ¿cuáles serían?',
] as const;

function organicAnswersToText(answers: unknown): string | null {
  if (!answers || typeof answers !== 'object') return null;
  const record = answers as Record<string, unknown>;
  const text = ORGANIC_QUESTIONS.map((question, index) => {
    const answer = record[String(index)];
    return typeof answer === 'string' && answer.trim() ? `${question}\n${answer.trim()}` : null;
  })
    .filter(Boolean)
    .join('\n\n');
  return text || null;
}

/** Fase 1 del PDF: "Quiero que me ayudes a crear la estrategia de contenido para X." */
export function pillarsPrompt(brandName: string, briefing: string): string {
  return `Quiero que me ayudes a crear la estrategia de contenido para ${brandName}.

${briefing}

Quiero que comencemos primero con los pilares y tópicos.

Responde únicamente con un JSON válido, sin texto alrededor, con esta forma:
{"pillars":[{"name":"...","description":"...","topics":[{"name":"...","description":"..."}]}]}
Deben ser exactamente 4 pilares y exactamente 4 tópicos por pilar.`;
}

/** Fase 2 del PDF: "Ahora dame los temas de cada tópico del pilar N." */
export function brainstormPrompt(pillarName: string, topicNames: string[]): string {
  return `Ahora dame los temas de cada tópico del pilar "${pillarName}".

Sus tópicos son: ${topicNames.map((name) => `"${name}"`).join(', ')}.

Si te cuesta encontrar temas, piensa en los dolores de los seguidores sobre el tópico.

Responde únicamente con un JSON válido, sin texto alrededor, con esta forma:
{"topics":[{"name":"...","themes":[{"title":"...","description":"..."}]}]}
Cada tópico debe traer al menos 10 temas.`;
}

/** Fase 2 del PDF: identificar secciones a partir de las que ya nombró el usuario. */
export function sectionsPrompt(
  pillarName: string,
  seedTopicName: string,
  seedSectionNames: string[],
  otherTopicNames: string[],
): string {
  return `Quiero hacer secciones de contenido con algunos temas para aprovechar más su creación. Las secciones las usamos para hablar de un mismo tema varias veces.

Del tópico "${seedTopicName}" quiero estas secciones:
${seedSectionNames.map((name) => `“${name}”`).join('\n')}

Ayúdame a identificar secciones de los otros tópicos de este pilar (${pillarName}): ${otherTopicNames
    .map((name) => `"${name}"`)
    .join(', ')}.

Recuerda que una idea se convierte en sección solo si tiene varios temas y tiene una periodicidad.

Responde únicamente con un JSON válido, sin texto alrededor, con esta forma:
{"topics":[{"name":"...","sections":[{"name":"...","description":"...","periodicity":"..."}]}]}
Propón al menos 3 secciones por tópico.`;
}

/** Fase 3 del PDF: 10 títulos llamativos por sección. */
export function sectionThemesPrompt(sectionName: string, sectionDescription: string): string {
  return `Tengo una sección de contenido que se llama ${sectionName} y trata sobre ${sectionDescription}

Quiero que me ayudes con ideas de contenido para esta sección. Dame 10 en forma de títulos llamativos y una breve explicación de lo que haría.

Responde únicamente con un JSON válido, sin texto alrededor, con esta forma:
{"themes":[{"title":"...","description":"..."}]}`;
}
