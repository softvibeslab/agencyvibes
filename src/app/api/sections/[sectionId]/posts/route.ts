import { PostFormat } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { handleRouteError, ok } from '@/lib/http';
import { METHOD } from '@/lib/method/rules';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ sectionId: string }> };

const bodySchema = z.object({
  themeId: z.string().nullable().optional(),
  title: z.string().trim().min(1).max(300),
  format: z.nativeEnum(PostFormat).nullable().optional(),
  template: z.string().trim().max(200).nullable().optional(),
  publishedAt: z.coerce.date().nullable().optional(),
  publishTime: z.string().trim().max(10).nullable().optional(),
  /** Marca el post como uno de los 3 de la prueba de la sección. */
  isTest: z.boolean().default(false),
});

export async function GET(_request: Request, { params }: Params) {
  try {
    const { sectionId } = await params;
    const posts = await prisma.post.findMany({
      where: { sectionId },
      orderBy: [{ testIndex: 'asc' }, { publishedAt: 'asc' }, { createdAt: 'asc' }],
    });
    return ok({ posts });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request, { params }: Params) {
  try {
    const { sectionId } = await params;
    const input = bodySchema.parse(await request.json());

    let testIndex: number | null = null;
    if (input.isTest) {
      const testCount = await prisma.post.count({
        where: { sectionId, testIndex: { not: null } },
      });
      if (testCount >= METHOD.TEST_POSTS_PER_SECTION) {
        return ok(
          { error: `La sección ya tiene sus ${METHOD.TEST_POSTS_PER_SECTION} posts de prueba.` },
          { status: 409 },
        );
      }
      testIndex = testCount + 1;
    }

    const post = await prisma.post.create({
      data: {
        sectionId,
        themeId: input.themeId ?? null,
        title: input.title,
        format: input.format ?? null,
        template: input.template ?? null,
        publishedAt: input.publishedAt ?? null,
        publishTime: input.publishTime ?? null,
        testIndex,
      },
    });

    return ok({ post }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
