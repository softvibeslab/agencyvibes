'use client';

import { useState } from 'react';
import { Card } from '@/components/ui';
import { METHOD } from '@/lib/method/rules';
import { PillarsSetup } from './pillars-setup';
import { StrategyBoard } from './strategy-board';
import { TrackingBoard } from './tracking-board';
import type { BrandTree } from './types';

const TABS = ['Estrategia', 'Pruebas y seguimiento'] as const;

export function BrandWorkspace({ brand }: { brand: BrandTree }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Estrategia');

  if (brand.pillars.length < METHOD.PILLARS_PER_BRAND) {
    return <PillarsSetup brand={brand} />;
  }

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={
              tab === item
                ? 'rounded-lg bg-slate-800 px-4 py-2 text-sm text-slate-100'
                : 'rounded-lg px-4 py-2 text-sm text-slate-400 hover:text-slate-100'
            }
          >
            {item}
          </button>
        ))}
      </div>

      {tab === 'Estrategia' ? (
        <StrategyBoard brand={brand} />
      ) : brand.idealInteraction === null ? (
        <Card className="text-sm text-slate-400">
          Define la interacción ideal de la cuenta antes de medir posts: es la referencia contra la
          que se juzga cada uno de los 3 posts de prueba.
        </Card>
      ) : (
        <TrackingBoard brand={brand} idealInteraction={brand.idealInteraction} />
      )}
    </div>
  );
}
