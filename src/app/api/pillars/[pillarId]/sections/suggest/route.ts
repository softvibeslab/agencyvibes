import { MethodPhase } from '@prisma/client';
import { z } from 'zod';
import { parseAiJson } from '@/lib/ai/json';
import { prisma } from '@/lib/db';
import { fail, handleRouteError, ok } from '@/lib/http';
import { sendTurn } from '@/lib/method/conversation';
import { matchByName } from '@/lib/method/match';
import { sectionsPrompt } from '@/lib/method/prompts';
import { sectionsResponseSchema } from '@/lib/method/schemas';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

type Params = { params: Promise<{ pillarId: string }> };

const bodySchema = z.object({
  /** Tópico y secciones que el usuario ya detectó a mano; la IA imita ese criterio. */
  seedTopicId: z.string(),
  seedSectionNames: z.array(z.string().trim().min(1)).min(1).max(10),
});

/** Fase 2: identificar secciones en el resto de tópicos del pilar. */
export async function POST(request: Request, { params }: Params) {
  try {
    const { pillarId } = await params;
    const { seedTopicId, seedSectionNames } = bodySchema.parse(await request.json());

    const pillar = await prisma.pillar.findUniqueOrThrow({
      where: { id: pillarId },
      include: { topics: { orderBy: { position: 'asc' } } },
    });
    const seedTopic = pillar.topics.find((topic) => topic.id === seedTopicId);
    if (!seedTopic) return fail('El tópico semilla no pertenece a este pilar.', 422);

    const prompt = sectionsPrompt(
      pillar.name,
      seedTopic.name,
      seedSectionNames,
      pillar.topics.filter((topic) => topic.id !== seedTopicId).map((topic) => topic.name),
    );
    const { text, provider } = await sendTurn(pillar.brandId, prompt, MethodPhase.BRAINSTORM);
    const suggestion = parseAiJson(text, sectionsResponseSchema, provider);

    const suggestions = suggestion.topics.flatMap((suggested) => {
      const topic = matchByName(pillar.topics, suggested.name);
      if (!topic) return [];
      return suggested.sections.map((section) => ({
        topicId: topic.id,
        topicName: topic.name,
        name: section.name,
        description: section.description,
        periodicity: section.periodicity,
      }));
    });

    return ok({ suggestions });
  } catch (error) {
    return handleRouteError(error);
  }
}
