import { MethodPhase, ThemeSource } from '@prisma/client';
import { parseAiJson } from '@/lib/ai/json';
import { prisma } from '@/lib/db';
import { handleRouteError, ok } from '@/lib/http';
import { sendTurn } from '@/lib/method/conversation';
import { matchByName } from '@/lib/method/match';
import { brainstormPrompt } from '@/lib/method/prompts';
import { brainstormResponseSchema } from '@/lib/method/schemas';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

type Params = { params: Promise<{ pillarId: string }> };

/** Fase 2: tormenta de ideas — al menos 10 temas por tópico del pilar. */
export async function POST(_request: Request, { params }: Params) {
  try {
    const { pillarId } = await params;
    const pillar = await prisma.pillar.findUniqueOrThrow({
      where: { id: pillarId },
      include: { topics: { orderBy: { position: 'asc' } } },
    });

    const prompt = brainstormPrompt(
      pillar.name,
      pillar.topics.map((topic) => topic.name),
    );
    const { text, provider } = await sendTurn(pillar.brandId, prompt, MethodPhase.BRAINSTORM);
    const suggestion = parseAiJson(text, brainstormResponseSchema, provider);

    const created = await prisma.$transaction(
      suggestion.topics.flatMap((suggested) => {
        const topic = matchByName(pillar.topics, suggested.name);
        if (!topic) return [];
        return [
          prisma.theme.createMany({
            data: suggested.themes.map((theme, index) => ({
              topicId: topic.id,
              title: theme.title,
              description: theme.description,
              source: ThemeSource.AI,
              position: index,
            })),
          }),
        ];
      }),
    );

    const themes = await prisma.theme.findMany({
      where: { topic: { pillarId } },
      orderBy: [{ topicId: 'asc' }, { position: 'asc' }],
    });

    return ok({ themes, batches: created.length });
  } catch (error) {
    return handleRouteError(error);
  }
}
