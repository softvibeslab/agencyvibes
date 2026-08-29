import { AiProviderId } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/db';

export const AI_SETTINGS_KEY = 'ai';

export const aiSettingsSchema = z.object({
  activeProvider: z.nativeEnum(AiProviderId).default(AiProviderId.HERMES),
  model: z.string().trim().max(120).nullable().default(null),
  /** Si el proveedor activo falla, reintenta con el primero disponible. */
  fallbackEnabled: z.boolean().default(true),
});

export type AiSettings = z.infer<typeof aiSettingsSchema>;

export const DEFAULT_AI_SETTINGS: AiSettings = {
  activeProvider: AiProviderId.HERMES,
  model: null,
  fallbackEnabled: true,
};

export async function getAiSettings(): Promise<AiSettings> {
  const row = await prisma.appSetting.findUnique({ where: { key: AI_SETTINGS_KEY } });
  const parsed = aiSettingsSchema.safeParse(row?.value);
  return parsed.success ? parsed.data : DEFAULT_AI_SETTINGS;
}

export async function saveAiSettings(input: unknown): Promise<AiSettings> {
  const settings = aiSettingsSchema.parse(input);
  await prisma.appSetting.upsert({
    where: { key: AI_SETTINGS_KEY },
    create: { key: AI_SETTINGS_KEY, value: settings },
    update: { value: settings },
  });
  return settings;
}
