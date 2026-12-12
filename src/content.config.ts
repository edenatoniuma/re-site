import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const demos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/demos' }),
  schema: z.object({
    title: z.string(),
    year: z.number(),
    tags: z.array(z.string()),
    source: z.string().url().optional(),
    order: z.number().default(0),
  }),
});

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    summary: z.string(),
    tags: z.array(z.string()),
    project: z.string().optional(),
    draft: z.boolean().default(false),
    cover: z.object({
      song: z.object({
        title: z.string(),
        artist: z.string(),
        album: z.string(),
      }).optional(),
      kind: z.enum(['trace', 'release', 'pipeline', 'tenant']),
      colorA: z.string(),
      colorB: z.string(),
      seed: z.number().default(1),
    }),
  }),
});

export const collections = { demos, posts };
