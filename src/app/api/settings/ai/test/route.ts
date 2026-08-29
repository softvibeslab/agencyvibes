import { AiProviderId } from '@prisma/client';
import { z } from 'zod';
import { getProvider } from '@/lib/ai/registry';
import { handleRouteError, ok } from '@/lib/http';

export const dynamic = 'force-dynamic';

const bodySchema = z.object({ provider: z.nativeEnum(AiProviderId) });

export async function POST(request: Request) {
  try {
    const { provider: id } = bodySchema.parse(await request.json());
    const provider = getProvider(id);

    const startedAt = Date.now();
    const result = await provider.ask(
      'Responde únicamente con la palabra: listo',
      { conversationId: null },
    );

    return ok({
      provider: id,
      latencyMs: Date.now() - startedAt,
      reply: result.text.slice(0, 200),
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
