import { MethodPhase, ThemeSource } from '@prisma/client';
import { parseAiJson } from '@/lib/ai/json';
import { prisma } from '@/lib/db';
import { handleRouteError, ok } from '@/lib/http';
import { sendTurn } from '@/lib/method/conversation';
import { sectionThemesPrompt } from '@/lib/method/prompts';
import { sectionThemesResponseSchema } from '@/lib/method/schemas';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

type Params = { params: Promise<{ sectionId: string }> };

/** Fase 3: 10 títulos llamativos para la sección, encadenados al mismo hilo. */
export async function POST(_request: Request, { params }: Params) {
  try {
    const { sectionId } = await params;
    const section = await prisma.section.findUniqueOrThrow({
      where: { id: sectionId },
      include: { topic: { include: { pillar: true } } },
    });

    const prompt = sectionThemesPrompt(section.name, section.description || section.name);
    const { text, provider } = await sendTurn(
      section.topic.pillar.brandId,
      prompt,
      MethodPhase.SECTION_THEMES,
    );
    const suggestion = parseAiJson(text, sectionThemesResponseSchema, provider);

    const offset = await prisma.theme.count({ where: { sectionId } });
    await prisma.theme.createMany({
      data: suggestion.themes.map((theme, index) => ({
        topicId: section.topicId,
        sectionId,
        title: theme.title,
        description: theme.description,
        source: ThemeSource.AI,
        position: offset + index,
      })),
    });

    const themes = await prisma.theme.findMany({
      where: { sectionId },
      orderBy: { position: 'asc' },
    });
    return ok({ themes });
  } catch (error) {
    return handleRouteError(error);
  }
}
