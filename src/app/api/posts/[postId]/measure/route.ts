import { prisma } from '@/lib/db';
import { fail, handleRouteError, ok } from '@/lib/http';
import { nextTestAdjustments } from '@/lib/method/rules';
import { postResultSchema } from '@/lib/method/schemas';
import { measurePost } from '@/lib/method/sections';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ postId: string }> };

/** Registra la interacción del post medida a las 24 h y recalcula la sección. */
export async function POST(request: Request, { params }: Params) {
  try {
    const { postId } = await params;
    const measurement = postResultSchema.parse(await request.json());

    const post = await prisma.post.findUniqueOrThrow({
      where: { id: postId },
      include: { section: { include: { topic: { include: { pillar: true } } } } },
    });
    const brand = await prisma.brand.findUniqueOrThrow({
      where: { id: post.section.topic.pillar.brandId },
    });

    if (brand.idealInteraction === null) {
      return fail(
        'Define primero la interacción ideal de la cuenta en los datos de la marca.',
        409,
      );
    }

    const section = await measurePost(postId, measurement, brand.idealInteraction);
    const updated = await prisma.post.findUniqueOrThrow({ where: { id: postId } });

    return ok({
      post: updated,
      section,
      adjustments: post.testIndex !== null ? nextTestAdjustments(updated.status) : [],
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
