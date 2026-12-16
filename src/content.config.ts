// Inhaltsmodell von RUTA. Jede Datei, die Pages CMS speichert, wird hier beim Build geprüft:
// fehlerhafte Inhalte stoppen den Build, die veröffentlichte Website bleibt dann unverändert.
import { defineCollection } from 'astro:content'
import { glob, file } from 'astro/loaders'
import { z } from 'astro/zod'

const L = z.object({ de: z.string().optional(), en: z.string().optional(), ru: z.string().optional() })
const str = z.string().nullish().transform((v) => v ?? '')
const bool = (d: boolean) => z.boolean().nullish().transform((v) => v ?? d)
const dateOpt = z.preprocess((v) => (v === '' ? null : v), z.coerce.date().nullish())
const LANGS_GLOB = '{de,en,ru}/**/*.md'

const button = z.object({ label: str, link: str, style: str })
const common = { _block: z.string(), anchor: str, hidden: bool(false), tone: str }
const section = z.discriminatedUnion('_block', [
  z.object({ ...common, _block: z.literal('hero'), eyebrow: str, heading: str, text: str, image: str, buttons: z.array(button).nullish() }),
  z.object({ ...common, _block: z.literal('text'), eyebrow: str, heading: str, body: str, image: str, image_alt: str, layout: str }),
  z.object({ ...common, _block: z.literal('cards'), eyebrow: str, heading: str, intro: str, style: str,
    items: z.array(z.object({ title: str, text: str, link: str, image: str })).nullish() }),
  z.object({ ...common, _block: z.literal('areas'), eyebrow: str, heading: str, intro: str }),
  z.object({ ...common, _block: z.literal('list'), eyebrow: str, heading: str, intro: str, collection: z.enum(['projects', 'news', 'events', 'documents']), limit: z.number().nullish(), show: str, more_link: str }),
  z.object({ ...common, _block: z.literal('gallery'), eyebrow: str, heading: str,
    images: z.array(z.object({ image: str, alt: str, caption: str })).nullish() }),
  z.object({ ...common, _block: z.literal('video'), eyebrow: str, heading: str, url: str, file: str, poster: str, caption: str }),
  z.object({ ...common, _block: z.literal('reel'), eyebrow: str, heading: str, intro: str, format: str,
    videos: z.array(z.object({ file: str, poster: str, title: str })).nullish() }),
  z.object({ ...common, _block: z.literal('quote'), text: str, author: str }),
  z.object({ ...common, _block: z.literal('cta'), heading: str, text: str, buttons: z.array(button).nullish() }),
  z.object({ ...common, _block: z.literal('contact'), heading: str, text: str }),
])

const pages = defineCollection({
  loader: glob({ base: './src/content/pages', pattern: LANGS_GLOB }),
  schema: z.object({
    title: z.string(),
    description: str,
    published: bool(true),
    sections: z.array(section).nullish().transform((v) => v ?? []),
    seo: z.object({ title: str, image: str, noindex: bool(false) }).nullish(),
  }),
})

const areas = defineCollection({
  loader: glob({ base: './src/content/areas', pattern: LANGS_GLOB }),
  schema: z.object({
    title: z.string(),
    status: z.enum(['active', 'building', 'planned']).default('planned'),
    summary: str,
    cover: str,
    order: z.number().nullish().transform((v) => v ?? 100),
    published: bool(true),
  }),
})

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: LANGS_GLOB }),
  schema: z.object({
    title: z.string(),
    status: z.enum(['planned', 'active', 'completed']).default('planned'),
    area: str,
    summary: str,
    cover: str,
    gallery: z.array(z.string()).nullish(),
    link: str,
    order: z.number().nullish().transform((v) => v ?? 100),
    published: bool(true),
  }),
})

const news = defineCollection({
  loader: glob({ base: './src/content/news', pattern: LANGS_GLOB }),
  schema: z.object({ title: z.string(), date: z.coerce.date(), summary: str, cover: str, published: bool(true) }),
})

const events = defineCollection({
  loader: glob({ base: './src/content/events', pattern: LANGS_GLOB }),
  schema: z.object({
    title: z.string(),
    start: z.coerce.date(),
    end: dateOpt,
    location: str,
    online: str,
    registration: str,
    summary: str,
    cover: str,
    published: bool(true),
  }),
})

const documents = defineCollection({
  loader: glob({ base: './src/content/documents', pattern: LANGS_GLOB }),
  schema: z.object({
    title: z.string(),
    category: z.enum(['statute', 'report', 'finance', 'transparency', 'policy', 'other']).default('other'),
    date: dateOpt,
    file: str,
    link: str,
    summary: str,
    published: bool(true),
  }),
})

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Farbe im Format #RRGGBB')
const settings = defineCollection({
  loader: file('./src/content/settings/site.json', { parser: (t) => [{ id: 'site', ...JSON.parse(t) }] }),
  schema: z.object({
    name: z.string(),
    logo: str,
    logo_alt: str,
    favicon: str,
    tagline: L,
    description: L,
    og_image: str,
    theme: z.object({
      ink: color, paper: color, accent: color, link: color,
      heading_font: z.string(), body_font: z.string(),
      background: z.enum(['plain', 'grid', 'dots', 'image']).default('grid'),
      background_image: str,
      corners: z.enum(['sharp', 'soft', 'round']).default('soft'),
      motion: bool(true),
    }),
    contact: z.object({ email: str, phone: str, address: str, form_url: str }),
    social: z.array(z.object({ platform: z.string(), url: z.string() })).nullish().transform((v) => v ?? []),
    modules: z.object({ areas: bool(true), projects: bool(true), news: bool(true), events: bool(true), documents: bool(true) }),
    footer_note: L,
  }),
})

const navigation = defineCollection({
  loader: file('./src/content/settings/navigation.json', { parser: (t) => [{ id: 'navigation', ...JSON.parse(t) }] }),
  schema: z.object({
    main: z.array(z.object({ label: L, link: z.string(), visible: bool(true) })),
    footer: z.array(z.object({ label: L, link: z.string(), visible: bool(true) })),
  }),
})

const ui = defineCollection({
  loader: file('./src/content/settings/ui.json', { parser: (t) => [{ id: 'ui', ...JSON.parse(t) }] }),
  schema: z.record(z.string(), z.any()),
})

export const collections = { pages, areas, projects, news, events, documents, settings, navigation, ui }
