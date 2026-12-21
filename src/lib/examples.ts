// Examples of one mode in one language: code from the English file, text from its translation.
import { getCollection, getEntry } from 'astro:content';
import type { Mode } from './engine/types.ts';
import type { Locale } from './locales.ts';

/** Code of the first ```js fence in an example's markdown body; a missing fence fails the build. */
const extractCode = (id: string, body = '') => {
  const code = body.match(/```js\r?\n([\s\S]*?)```/)?.[1]?.trimEnd();
  if (!code) throw new Error(`Example "${id}" has no js code fence`);
  return code;
};

/** Optional book-style walkthrough: everything after the code fence. */
const extractWalkthrough = (body = '') => body.split(/```js\r?\n[\s\S]*?```/)[1]?.trim() || undefined;

/** Every example of `mode` in picker order; a missing translation fails the build. */
export async function loadExamples(mode: Mode, locale: Locale) {
  const collection = mode === 'node' ? 'nodeExamples' : 'browserExamples';
  const localized = async (id: string, data: { title: string; summary: string }, body = '') => {
    if (locale === 'en')
      return { title: data.title, summary: data.summary, walkthrough: extractWalkthrough(body) };
    const entry = await getEntry('exampleTranslations', `${mode}/${locale}/${id}`);
    if (!entry) throw new Error(`Example "${mode}/${id}" has no ${locale} translation`);
    return {
      title: entry.data.title,
      summary: entry.data.summary,
      walkthrough: entry.body?.trim() || undefined,
    };
  };
  return Promise.all(
    (await getCollection(collection))
      .sort((a, b) => a.data.order - b.data.order)
      .map(async ({ id, data, body }) => ({
        slug: data.slug,
        group: data.group,
        code: extractCode(id, body),
        ...(await localized(id, data, body)),
      })),
  );
}
