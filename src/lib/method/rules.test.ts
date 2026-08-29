import { PostStatus, SectionHealth, SectionTestStatus } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import {
  idealInteraction,
  nextTestAdjustments,
  postStatus,
  sectionHealth,
  sectionTestStatus,
  totalInteraction,
} from './rules';

describe('interacción', () => {
  it('suma likes, comentarios, compartidos y guardados', () => {
    expect(totalInteraction({ likes: 100, comments: 10, shares: 5, saves: 20 })).toBe(135);
  });

  it('clasifica el post contra la interacción ideal', () => {
    expect(postStatus(120, 100)).toBe(PostStatus.EXCEEDED);
    expect(postStatus(100, 100)).toBe(PostStatus.MET);
    expect(postStatus(99, 100)).toBe(PostStatus.NOT_MET);
  });
});

describe('estado de prueba de la sección', () => {
  const { MET, EXCEEDED, NOT_MET } = PostStatus;

  it('queda No Empezada sin posts y Empezada con menos de 3', () => {
    expect(sectionTestStatus([])).toBe(SectionTestStatus.NOT_STARTED);
    expect(sectionTestStatus([MET, NOT_MET])).toBe(SectionTestStatus.STARTED);
  });

  it('queda Vigente con 2 de 3 que funcionaron', () => {
    expect(sectionTestStatus([MET, NOT_MET, EXCEEDED])).toBe(SectionTestStatus.ACTIVE);
  });

  it('queda No funcionó con 2 de 3 que fallaron', () => {
    expect(sectionTestStatus([NOT_MET, NOT_MET, MET])).toBe(SectionTestStatus.FAILED);
  });
});

describe('interacción ideal de la sección', () => {
  it('es la media de los posts de prueba', () => {
    expect(idealInteraction([100, 200, 300])).toBe(200);
    expect(idealInteraction([])).toBeNull();
  });
});

describe('Estado SC', () => {
  it('es Buena cuando la mayoría supera la ideal', () => {
    expect(sectionHealth([120, 130, 90], 100)).toBe(SectionHealth.GOOD);
  });

  it('es Normal cuando la mayoría la cumple sin superarla', () => {
    expect(sectionHealth([100, 100, 80], 100)).toBe(SectionHealth.NORMAL);
  });

  it('es Saturada cuando cae pero sigue sobre el 60% de la ideal', () => {
    expect(sectionHealth([70, 65, 80], 100)).toBe(SectionHealth.SATURATED);
  });

  it('Dejó de Funcionar cuando ninguno de los últimos posts llega al 60%', () => {
    expect(sectionHealth([50, 40, 30, 20, 10], 100)).toBe(SectionHealth.STOPPED);
  });

  it('solo mira los últimos 5 posts', () => {
    expect(sectionHealth([10, 10, 10, 10, 10, 500], 100)).toBe(SectionHealth.STOPPED);
  });

  it('no calcula nada sin interacción ideal', () => {
    expect(sectionHealth([100], null)).toBeNull();
  });
});

describe('ajustes tras un post de prueba fallido', () => {
  it('pide cambiar hora, plantilla y formato', () => {
    expect(nextTestAdjustments(PostStatus.NOT_MET)).toHaveLength(3);
    expect(nextTestAdjustments(PostStatus.MET)).toEqual([]);
    expect(nextTestAdjustments(null)).toEqual([]);
  });
});
