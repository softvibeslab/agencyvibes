import { prisma } from '@/lib/db';
import { handleRouteError, ok } from '@/lib/http';
import { brandInputSchema } from '@/lib/method/schemas';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ brandId: string }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    const { brandId } = await params;
    const brand = await prisma.brand.findUniqueOrThrow({
      where: { id: brandId },
      include: {
        pillars: {
          orderBy: { position: 'asc' },
          include: {
            topics: {
              orderBy: { position: 'asc' },
              include: {
                themes: { orderBy: { position: 'asc' } },
                sections: { orderBy: { position: 'asc' } },
              },
            },
          },
        },
      },
    });
    return ok({ brand });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const { brandId } = await params;
    const input = brandInputSchema.partial().parse(await request.json());
    const brand = await prisma.brand.update({
      where: { id: brandId },
      data: {
        ...input,
        organicAnswers: input.organicAnswers ?? undefined,
      },
    });
    return ok({ brand });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    const { brandId } = await params;
    await prisma.brand.delete({ where: { id: brandId } });
    return ok({ deleted: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
