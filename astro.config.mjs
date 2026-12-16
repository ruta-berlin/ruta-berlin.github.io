// RUTA – Astro-Konfiguration. Statische Website für GitHub Pages.
// SITE_URL und BASE_PATH setzt der GitHub-Actions-Workflow automatisch (actions/configure-pages).
// Zeiten aus dem CMS (z. B. 2026-05-12T18:00) sind Berliner Ortszeit ohne Zone: als UTC lesen und ausgeben = unverändert.
process.env.TZ = 'UTC'
import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'

const site = process.env.SITE_URL || 'http://localhost:4321'
const base = process.env.BASE_PATH || '/'

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'never' },
  integrations: [
    sitemap({
      i18n: { defaultLocale: 'de', locales: { de: 'de-DE', en: 'en', ru: 'ru' } },
      filter: (page) => !page.includes('/404'),
    }),
  ],
  devToolbar: { enabled: false },
  // Skripte immer als Datei ausliefern (Content-Security-Policy erlaubt kein Inline-JavaScript)
  vite: { build: { assetsInlineLimit: 0 } },
})
