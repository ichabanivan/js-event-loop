// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://ichabanivan.github.io',
  base: '/js-event-loop',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  // `en` lives at the root; keep `locales` in sync with src/lib/locales.ts.
  i18n: { defaultLocale: 'en', locales: ['en', 'ru', 'ua'], routing: { prefixDefaultLocale: false } },
  integrations: [
    react(),
    sitemap({
      filter: (page) => !page.includes('/styleguide/'),
      i18n: { defaultLocale: 'en', locales: { en: 'en', ru: 'ru', ua: 'uk' } },
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
