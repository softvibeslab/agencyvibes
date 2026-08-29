import { MethodPhase } from '@prisma/client';
import { prisma } from '@/lib/db';
import { handleRouteError, ok } from '@/lib/http';
import { pillarsInputSchema } from '@/lib/method/schemas';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ brandId: string }> };

/** Fase 1: guarda los 4 pilares x 4 tópicos que aprobó el usuario. */
export async function PUT(request: Request, { params }: Params) {
  try {
    const { brandId } = await params;
    const { pillars } = pillarsInputSchema.parse(await request.json());

    await prisma.$transaction([
      prisma.pillar.deleteMany({ where: { brandId } }),
      ...pillars.map((pillar, pillarIndex) =>
        prisma.pillar.create({
          data: {
            brandId,
            name: pillar.name,
            description: pillar.description,
            position: pillarIndex,
            topics: {
              create: pillar.topics.map((topic, topicIndex) => ({
                name: topic.name,
                description: topic.description,
                position: topicIndex,
              })),
            },
          },
        }),
      ),
      prisma.brand.update({ where: { id: brandId }, data: { phase: MethodPhase.BRAINSTORM } }),
    ]);

    const saved = await prisma.pillar.findMany({
      where: { brandId },
      orderBy: { position: 'asc' },
      include: { topics: { orderBy: { position: 'asc' } } },
    });
    return ok({ pillars: saved });
  } catch (error) {
    return handleRouteError(error);
  }
}
