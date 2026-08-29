import { z } from 'zod';
import { prisma } from '@/lib/db';
import { handleRouteError, ok } from '@/lib/http';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ topicId: string }> };

const bodySchema = z.object({
  sections: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        description: z.string().trim().max(1000).optional().default(''),
        periodicity: z.string().trim().max(120).optional().default(''),
        selected: z.boolean().default(false),
        /** Temas del tópico que dieron origen a la sección. */
        themeIds: z.array(z.string()).default([]),
      }),
    )
    .max(30),
});

/** Fase 2: el usuario convierte temas en secciones (varios temas + periodicidad). */
export async function POST(request: Request, { params }: Params) {
  try {
    const { topicId } = await params;
    const { sections } = bodySchema.parse(await request.json());

    const existing = await prisma.section.count({ where: { topicId } });

    const created = await Promise.all(
      sections.map((section, index) =>
        prisma.section.create({
          data: {
            topicId,
            name: section.name,
            description: section.description,
            periodicity: section.periodicity || null,
            selected: section.selected,
            position: existing + index,
            themes: section.themeIds.length
              ? { connect: section.themeIds.map((id) => ({ id })) }
              : undefined,
          },
        }),
      ),
    );

    return ok({ sections: created }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
