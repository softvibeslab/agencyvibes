import Link from 'next/link';
import { Badge, Button, Card } from '@/components/ui';
import { prisma } from '@/lib/db';
import { PHASE_LABELS } from '@/lib/method/rules';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const brands = await prisma.brand.findMany({
    orderBy: { updatedAt: 'desc' },
    include: { _count: { select: { pillars: true } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Marcas</h1>
          <p className="mt-1 text-sm text-slate-400">
            Cada marca recorre las 6 fases del Método Definitivo en un solo hilo con el agente.
          </p>
        </div>
        <Link href="/marcas/nueva">
          <Button>Nueva marca</Button>
        </Link>
      </div>

      {brands.length === 0 ? (
        <Card className="text-sm text-slate-400">
          Todavía no hay marcas. Crea la primera para arrancar por la Fase 1 (pilares y tópicos).
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {brands.map((brand) => (
            <Link key={brand.id} href={`/marcas/${brand.id}`}>
              <Card className="h-full transition hover:border-violet-700">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-medium">{brand.name}</h2>
                    <p className="text-xs text-slate-500">
                      {brand.type === 'PERSONAL' ? 'Marca personal' : 'Negocio'}
                      {brand.niche ? ` · ${brand.niche}` : ''}
                    </p>
                  </div>
                  <Badge tone="info">{PHASE_LABELS[brand.phase]}</Badge>
                </div>
                <p className="mt-4 text-xs text-slate-400">
                  {brand._count.pillars} pilares ·{' '}
                  {brand.idealInteraction
                    ? `interacción ideal ${brand.idealInteraction}`
                    : 'interacción ideal sin definir'}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
