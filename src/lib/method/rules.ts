import { MethodPhase, PostStatus, SectionHealth, SectionTestStatus } from '@prisma/client';

/** Reglas duras del Método Definitivo. */
export const METHOD = {
  PILLARS_PER_BRAND: 4,
  TOPICS_PER_PILLAR: 4,
  MIN_THEMES_PER_TOPIC: 10,
  MIN_SECTIONS_PER_TOPIC: 3,
  SELECTED_SECTIONS_PER_PILLAR: 4,
  TEST_POSTS_PER_SECTION: 3,
  HEALTH_WINDOW: 5,
  SATURATION_RATIO: 0.6,
} as const;

export interface Interaction {
  likes: number;
  comments: number;
  shares: number;
  saves: number;
}

/** Interacción = likes + comentarios + compartidos + guardados, medida a las 24 h. */
export function totalInteraction({ likes, comments, shares, saves }: Interaction): number {
  return likes + comments + shares + saves;
}

export function postStatus(interaction: number, ideal: number): PostStatus {
  if (interaction > ideal) return PostStatus.EXCEEDED;
  if (interaction >= ideal) return PostStatus.MET;
  return PostStatus.NOT_MET;
}

export function postWorked(status: PostStatus): boolean {
  return status === PostStatus.MET || status === PostStatus.EXCEEDED;
}

/**
 * Estado de prueba de una sección tras sus 3 posts:
 * Vigente si al menos 2 funcionaron, No funcionó si al menos 2 fallaron.
 */
export function sectionTestStatus(testPostStatuses: PostStatus[]): SectionTestStatus {
  const done = testPostStatuses.length;
  if (done === 0) return SectionTestStatus.NOT_STARTED;
  if (done < METHOD.TEST_POSTS_PER_SECTION) return SectionTestStatus.STARTED;
  const worked = testPostStatuses.filter(postWorked).length;
  return worked >= 2 ? SectionTestStatus.ACTIVE : SectionTestStatus.FAILED;
}

/** Interacción ideal de la sección = media de la interacción de sus 3 posts de prueba. */
export function idealInteraction(testInteractions: number[]): number | null {
  if (testInteractions.length === 0) return null;
  const sum = testInteractions.reduce((total, value) => total + value, 0);
  return sum / testInteractions.length;
}

/**
 * "Estado SC" sobre los últimos 5 posts publicados:
 * Buena si supera la media en la mayoría, Normal si la cumple en la mayoría,
 * Saturada si decayó pero sigue en >= 60% de la ideal,
 * Dejó de Funcionar si los últimos 5 ya no llegan al 60%.
 */
export function sectionHealth(
  recentInteractions: number[],
  ideal: number | null,
): SectionHealth | null {
  if (!ideal || recentInteractions.length === 0) return null;
  const window = recentInteractions.slice(0, METHOD.HEALTH_WINDOW);
  const majority = Math.ceil(window.length / 2);
  const threshold = ideal * METHOD.SATURATION_RATIO;

  if (window.every((value) => value < threshold)) return SectionHealth.STOPPED;
  if (window.filter((value) => value > ideal).length >= majority) return SectionHealth.GOOD;
  if (window.filter((value) => value >= ideal).length >= majority) return SectionHealth.NORMAL;
  return SectionHealth.SATURATED;
}

/**
 * El PDF prohíbe repetir hora, plantilla y formato cuando un post de prueba falla.
 * Devuelve qué debe cambiar el usuario en el siguiente intento.
 */
export function nextTestAdjustments(previousStatus: PostStatus | null): string[] {
  if (!previousStatus || postWorked(previousStatus)) return [];
  return ['Cambiar la hora', 'Cambiar la plantilla', 'Cambiar el formato'];
}

export const SECTION_TEST_LABELS: Record<SectionTestStatus, string> = {
  NOT_STARTED: 'No Empezada',
  STARTED: 'Empezada',
  ACTIVE: 'Vigente',
  FAILED: 'No funcionó',
};

export const SECTION_HEALTH_LABELS: Record<SectionHealth, string> = {
  NORMAL: 'Normal',
  GOOD: 'Buena',
  SATURATED: 'Saturada',
  STOPPED: 'Dejó de Funcionar',
};

export const POST_STATUS_LABELS: Record<PostStatus, string> = {
  MET: 'Cumplió',
  EXCEEDED: 'Superó',
  NOT_MET: 'No cumplió',
};

export const PHASE_LABELS: Record<MethodPhase, string> = {
  CONTEXT: 'Fase 0 · Contexto',
  PILLARS: 'Fase 1 · Pilares y tópicos',
  BRAINSTORM: 'Fase 2 · Tormenta y secciones',
  SECTION_THEMES: 'Fase 3 · Temas de sección',
  FORMAT: 'Fase 4 · Formato y plantilla',
  TESTING: 'Fase 5 · Prueba',
  TRACKING: 'Fase 6 · Seguimiento',
  DONE: 'Completado',
};

export const PHASE_ORDER: MethodPhase[] = [
  MethodPhase.CONTEXT,
  MethodPhase.PILLARS,
  MethodPhase.BRAINSTORM,
  MethodPhase.SECTION_THEMES,
  MethodPhase.FORMAT,
  MethodPhase.TESTING,
  MethodPhase.TRACKING,
  MethodPhase.DONE,
];

export const FORMAT_LABELS = {
  CAROUSEL: 'Carrusel',
  SINGLE_IMAGE: 'Imagen simple',
  REEL: 'Reel',
} as const;
