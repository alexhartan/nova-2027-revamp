import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: ({ image }) =>
    z.object({
      title: z.string().max(60),
      description: z.string().max(160),
      scenes: z.array(z.object({ label: z.string(), href: z.string() })),
      hero: z.object({
        heading: z.string(),
        lede: z.string(),
        cta: z.object({ label: z.string(), href: z.string() }),
        results: z.object({ label: z.string(), href: z.string() }),
      }),
      customers: z.object({
        label: z.string(),
        logos: z.array(z.object({ name: z.string(), image: image(), width: z.number() })),
        more: z.string(),
      }),
      mission: z.object({
        eyebrow: z.string(),
        statement: z.string(),
        cta: z.object({ label: z.string(), href: z.string() }),
      }),
      kpis: z.array(
        z.object({
          value: z.string().regex(/^\d+\D*$/),
          label: z.string().regex(/^\S+( \S+){2,}$/, 'Use three words or more, the label fills three rows'),
        }),
      ),
      journey: z.object({
        label: z.string(),
        steps: z.array(z.object({ title: z.string(), text: z.string() })),
      }),
    }),
});

// The defaults of the settings panel for each scene. The workflow "Save the defaults" writes them.
const defaults = defineCollection({
  loader: file('./src/content/defaults.json'),
  schema: z.record(z.string(), z.number()),
});

export const collections = { pages, defaults };
