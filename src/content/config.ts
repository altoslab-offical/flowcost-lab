import { defineCollection, z } from 'astro:content';

const guidesCollection = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    description: z.string(),
    publishedAt: z.string(),
    updatedAt: z.string(),
    category: z.enum(['pricing', 'hosting', 'architecture', 'migration']),
    readTime: z.string(),
    keyTakeaway: z.string(),
    sources: z.array(
      z.object({
        label: z.string(),
        url: z.string(),
      })
    ),
  }),
});

export const collections = {
  guides: guidesCollection,
};
