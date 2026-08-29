import { PostFormat } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { handleRouteError, ok } from '@/lib/http';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ sectionId: string }> };

const patchSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(1000).optional(),
  periodicity: z.string().trim().max(120).nullable().optional(),
  format: z.nativeEnum(PostFormat).nullable().optional(),
  template: z.string().trim().max(200).nullable().optional(),
  productionTime: z.coerce.number().int().min(0).max(10_000).nullable().optional(),
  selected: z.boolean().optional(),
});

export async function PATCH(request: Request, { params }: Params) {
  try {
    const { sectionId } = await params;
    const data = patchSchema.parse(await request.json());
    const section = await prisma.section.update({ where: { id: sectionId }, data });
    return ok({ section });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    const { sectionId } = await params;
    await prisma.section.delete({ where: { id: sectionId } });
    return ok({ deleted: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
