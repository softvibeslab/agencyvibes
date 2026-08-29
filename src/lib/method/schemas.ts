import { z } from 'zod';
import { METHOD } from './rules';

export const pillarsResponseSchema = z.object({
  pillars: z
    .array(
      z.object({
        name: z.string().min(1),
        description: z.string().optional().default(''),
        topics: z
          .array(
            z.object({
              name: z.string().min(1),
              description: z.string().optional().default(''),
            }),
          )
          .min(1),
      }),
    )
    .min(1),
});

export const brainstormResponseSchema = z.object({
  topics: z
    .array(
      z.object({
        name: z.string().min(1),
        themes: z
          .array(
            z.object({
              title: z.string().min(1),
              description: z.string().optional().default(''),
            }),
          )
          .min(1),
      }),
    )
    .min(1),
});

export const sectionsResponseSchema = z.object({
  topics: z
    .array(
      z.object({
        name: z.string().min(1),
        sections: z
          .array(
            z.object({
              name: z.string().min(1),
              description: z.string().optional().default(''),
              periodicity: z.string().optional().default(''),
            }),
          )
          .min(1),
      }),
    )
    .min(1),
});

export const sectionThemesResponseSchema = z.object({
  themes: z
    .array(
      z.object({
        title: z.string().min(1),
        description: z.string().optional().default(''),
      }),
    )
    .min(1),
});

export const brandInputSchema = z.object({
  name: z.string().trim().min(1, 'Ponle nombre a la marca').max(120),
  type: z.enum(['BUSINESS', 'PERSONAL']),
  niche: z.string().trim().max(300).optional().nullable(),
  offer: z.string().trim().max(2000).optional().nullable(),
  audience: z.string().trim().max(2000).optional().nullable(),
  valueProp: z.string().trim().max(2000).optional().nullable(),
  networks: z.array(z.string().trim().min(1)).max(20).default([]),
  organicAnswers: z.record(z.string(), z.string()).optional().nullable(),
  /** Interacción ideal de la cuenta: media de interacción de los últimos posts. */
  idealInteraction: z.coerce.number().int().min(0).max(10_000_000).optional().nullable(),
});

export const pillarsInputSchema = z.object({
  pillars: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        description: z.string().trim().max(1000).optional().default(''),
        topics: z
          .array(
            z.object({
              name: z.string().trim().min(1),
              description: z.string().trim().max(1000).optional().default(''),
            }),
          )
          .length(METHOD.TOPICS_PER_PILLAR, `Cada pilar necesita ${METHOD.TOPICS_PER_PILLAR} tópicos`),
      }),
    )
    .length(METHOD.PILLARS_PER_BRAND, `El método pide ${METHOD.PILLARS_PER_BRAND} pilares`),
});

export const postResultSchema = z.object({
  likes: z.coerce.number().int().min(0).default(0),
  comments: z.coerce.number().int().min(0).default(0),
  shares: z.coerce.number().int().min(0).default(0),
  saves: z.coerce.number().int().min(0).default(0),
  publishedAt: z.coerce.date().optional().nullable(),
  publishTime: z.string().trim().max(10).optional().nullable(),
});
