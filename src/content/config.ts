import { defineCollection, z } from 'astro:content';

const team = defineCollection({
  type: 'content',
  schema: z.object({
    name: z.string(),
    role: z.string(),
    email: z.string().optional(),
    photo: z.string().optional(),
    photo2: z.string().optional(),
    status: z.enum(['current', 'alumni']),
    tier: z.enum(['leadership', 'postdoc', 'grad-student', 'research-tech', 'urop']).optional(),
    order: z.number().default(100),
    alumniYear: z.number().optional(),
  }),
});

const news = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    date: z.date(),
    images: z.array(z.string()).default([]),
  }),
});

const publications = defineCollection({
  type: 'content',
  schema: z.object({
    citationAuthors: z.string(),
    title: z.string(),
    journal: z.string(),
    year: z.number(),
    doi: z.string(),
    link: z.string().url(),
    order: z.number().default(100),
  }),
});

export const collections = { team, news, publications };
