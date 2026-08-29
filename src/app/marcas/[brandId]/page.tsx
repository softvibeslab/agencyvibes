import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge } from '@/components/ui';
import { prisma } from '@/lib/db';
import { PHASE_LABELS } from '@/lib/method/rules';
import { BrandWorkspace } from './workspace';

export const dynamic = 'force-dynamic';

export default async function BrandPage({ params }: { params: Promise<{ brandId: string }> }) {
  const { brandId } = await params;
  const brand = await prisma.brand.findUnique({
    where: { id: brandId },
    include: {
      pillars: {
        orderBy: { position: 'asc' },
        include: {
          topics: {
            orderBy: { position: 'asc' },
            include: {
              themes: { orderBy: { position: 'asc' } },
              sections: {
                orderBy: { position: 'asc' },
                include: {
                  themes: { orderBy: { position: 'asc' } },
                  posts: { orderBy: [{ testIndex: 'asc' }, { createdAt: 'asc' }] },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!brand) notFound();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{brand.name}</h1>
          <p className="mt-1 text-sm text-slate-400">
            {brand.type === 'PERSONAL' ? 'Marca personal' : 'Negocio'}
            {brand.niche ? ` · ${brand.niche}` : ''} ·{' '}
            {brand.idealInteraction
              ? `interacción ideal ${brand.idealInteraction}`
              : 'sin interacción ideal'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge tone="info">{PHASE_LABELS[brand.phase]}</Badge>
          <Link href="/" className="text-sm text-slate-400 hover:text-slate-100">
            Volver
          </Link>
        </div>
      </div>

      <BrandWorkspace brand={brand} />
    </div>
  );
}
