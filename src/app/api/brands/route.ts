import { prisma } from '@/lib/db';
import { handleRouteError, ok } from '@/lib/http';
import { brandInputSchema } from '@/lib/method/schemas';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const brands = await prisma.brand.findMany({
      orderBy: { updatedAt: 'desc' },
      include: { _count: { select: { pillars: true } } },
    });
    return ok({ brands });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const input = brandInputSchema.parse(await request.json());
    const brand = await prisma.brand.create({
      data: {
        name: input.name,
        type: input.type,
        niche: input.niche ?? null,
        offer: input.offer ?? null,
        audience: input.audience ?? null,
        valueProp: input.valueProp ?? null,
        networks: input.networks,
        idealInteraction: input.idealInteraction ?? null,
        organicAnswers: input.organicAnswers ?? undefined,
        phase: 'PILLARS',
      },
    });
    return ok({ brand }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
