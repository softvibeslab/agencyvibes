import type { Prisma } from '@prisma/client';

export type BrandTree = Prisma.BrandGetPayload<{
  include: {
    pillars: {
      include: {
        topics: {
          include: {
            themes: true;
            sections: { include: { themes: true; posts: true } };
          };
        };
      };
    };
  };
}>;

export type PillarNode = BrandTree['pillars'][number];
export type TopicNode = PillarNode['topics'][number];
export type SectionNode = TopicNode['sections'][number];
export type PostNode = SectionNode['posts'][number];
