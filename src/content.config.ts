import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { exampleGroups, type ExampleGroup } from './data/ui.ts';

const exampleSchema = z.object({
  title: z.string(),
  slug: z.string(),
  order: z.number().int(),
  group: z.enum(Object.keys(exampleGroups) as [ExampleGroup, ...ExampleGroup[]]),
  realNodeCheck: z.boolean(),
  summary: z.string(),
  expected: z.array(z.string()).optional(),
});

export const collections = {
  browserExamples: defineCollection({
    loader: glob({ base: './src/content/examples/browser', pattern: '*.md' }),
    schema: exampleSchema,
  }),
  nodeExamples: defineCollection({
    loader: glob({ base: './src/content/examples/node', pattern: '*.md' }),
    schema: exampleSchema,
  }),
  /** `<mode>/<locale>/<file>.md`: title, summary and walkthrough; the code comes from the English file. */
  exampleTranslations: defineCollection({
    loader: glob({ base: './src/content/examples', pattern: '*/*/*.md' }),
    schema: z.object({ title: z.string(), summary: z.string() }),
  }),
};
