import { MethodPhase } from '@prisma/client';
import { parseAiJson } from '@/lib/ai/json';
import { prisma } from '@/lib/db';
import { handleRouteError, ok } from '@/lib/http';
import { sendTurn } from '@/lib/method/conversation';
import { brandBriefing, pillarsPrompt } from '@/lib/method/prompts';
import { pillarsResponseSchema } from '@/lib/method/schemas';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

type Params = { params: Promise<{ brandId: string }> };

/** Fase 1: sugerencia de pilares y tópicos. No persiste: el usuario decide. */
export async function POST(_request: Request, { params }: Params) {
  try {
    const { brandId } = await params;
    const brand = await prisma.brand.findUniqueOrThrow({ where: { id: brandId } });

    const prompt = pillarsPrompt(brand.name, brandBriefing(brand));
    const { text, provider } = await sendTurn(brandId, prompt, MethodPhase.PILLARS);

    const suggestion = parseAiJson(text, pillarsResponseSchema, provider);
    return ok(suggestion);
  } catch (error) {
    return handleRouteError(error);
  }
}
