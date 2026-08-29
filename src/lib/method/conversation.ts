import { MethodPhase, type AiConversation, type AiProviderId } from '@prisma/client';
import { askActiveProvider } from '@/lib/ai/registry';
import { getAiSettings } from '@/lib/ai/settings';
import { prisma } from '@/lib/db';
import { MASTER_PROMPT } from './prompts';

/**
 * El método exige que todos los prompts corran en la misma conversación. Cada
 * marca tiene un único hilo que arranca con el Prompt Maestro.
 */
export async function getOrCreateConversation(brandId: string): Promise<AiConversation> {
  const existing = await prisma.aiConversation.findFirst({
    where: { brandId },
    orderBy: { createdAt: 'desc' },
  });
  if (existing) return existing;

  const settings = await getAiSettings();
  const conversation = await prisma.aiConversation.create({
    data: { brandId, provider: settings.activeProvider, model: settings.model },
  });

  const result = await askActiveProvider(MASTER_PROMPT, { providerId: undefined });
  await prisma.aiMessage.createMany({
    data: [
      {
        conversationId: conversation.id,
        role: 'user',
        content: MASTER_PROMPT,
        phase: MethodPhase.CONTEXT,
      },
      {
        conversationId: conversation.id,
        role: 'assistant',
        content: result.text,
        phase: MethodPhase.CONTEXT,
      },
    ],
  });

  return prisma.aiConversation.update({
    where: { id: conversation.id },
    data: { provider: result.provider, externalId: result.conversationId },
  });
}

export interface TurnResult {
  text: string;
  conversationId: string;
  provider: AiProviderId;
}

/** Envía un turno más sobre el hilo de la marca y lo deja registrado. */
export async function sendTurn(
  brandId: string,
  prompt: string,
  phase: MethodPhase,
): Promise<TurnResult> {
  const conversation = await getOrCreateConversation(brandId);

  const result = await askActiveProvider(prompt, {
    conversationId: conversation.externalId,
    providerId: conversation.provider,
    model: conversation.model,
  });

  await prisma.aiMessage.createMany({
    data: [
      { conversationId: conversation.id, role: 'user', content: prompt, phase },
      { conversationId: conversation.id, role: 'assistant', content: result.text, phase },
    ],
  });
  await prisma.aiConversation.update({
    where: { id: conversation.id },
    data: { externalId: result.conversationId, provider: result.provider },
  });

  return { text: result.text, conversationId: conversation.id, provider: result.provider };
}
