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
  integrations: [react(), sitemap({ filter: (page) => !page.includes('/styleguide/') })],
  vite: { plugins: [tailwindcss()] },
});
