import { prisma } from '@/lib/db';
import {
  idealInteraction,
  postStatus,
  sectionHealth,
  sectionTestStatus,
  totalInteraction,
} from './rules';
import type { PostStatus } from '@prisma/client';

/**
 * Recalcula la interacción ideal, el estado de prueba y el Estado SC de una
 * sección a partir de sus posts. Es la única fuente de verdad de esos campos.
 */
export async function recalculateSection(sectionId: string) {
  const posts = await prisma.post.findMany({
    where: { sectionId },
    orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
  });

  const measured = posts.filter((post) => post.interaction !== null);
  const testPosts = measured
    .filter((post) => post.testIndex !== null)
    .sort((a, b) => (a.testIndex ?? 0) - (b.testIndex ?? 0));

  const ideal = idealInteraction(testPosts.map((post) => post.interaction ?? 0));

  // Los posts de prueba se juzgan contra la interacción ideal de la cuenta,
  // que el usuario ya registró en cada uno al medirlos a las 24 h.
  const testStatuses = testPosts
    .map((post) => post.status)
    .filter((status): status is PostStatus => status !== null);

  const health = sectionHealth(
    measured.filter((post) => post.testIndex === null).map((post) => post.interaction ?? 0),
    ideal,
  );

  return prisma.section.update({
    where: { id: sectionId },
    data: {
      idealInteraction: ideal,
      testStatus: sectionTestStatus(testStatuses),
      health,
    },
  });
}

export interface PostMeasurement {
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  publishedAt?: Date | null;
  publishTime?: string | null;
}

/**
 * Registra la medición de un post a las 24 h. Los posts de prueba se comparan
 * contra la interacción ideal de la cuenta; los demás, contra la de la sección.
 */
export async function measurePost(
  postId: string,
  measurement: PostMeasurement,
  accountIdealInteraction: number,
) {
  const post = await prisma.post.findUniqueOrThrow({
    where: { id: postId },
    include: { section: true },
  });

  const interaction = totalInteraction(measurement);
  const reference =
    post.testIndex !== null
      ? accountIdealInteraction
      : (post.section.idealInteraction ?? accountIdealInteraction);

  await prisma.post.update({
    where: { id: postId },
    data: {
      ...measurement,
      interaction,
      status: postStatus(interaction, reference),
    },
  });

  return recalculateSection(post.sectionId);
}
