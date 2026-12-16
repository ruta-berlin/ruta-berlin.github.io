// Gemeinsame Hilfen: Sprachen, URLs, Daten mit Sprach-Fallback, Markdown für Blocktexte.
import { getCollection, getEntry, type CollectionEntry } from 'astro:content'
import { markdownToHtml } from 'satteri'

export const LANGS = ['de', 'en', 'ru'] as const
export type Lang = (typeof LANGS)[number]
export const DEFAULT: Lang = 'de'
export const LANG_NAMES: Record<Lang, string> = { de: 'Deutsch', en: 'English', ru: 'Русский' }
export const LOCALES: Record<Lang, string> = { de: 'de-DE', en: 'en-GB', ru: 'ru-RU' }
export const DETAIL = { areas: 'areas', projects: 'projects', news: 'news', events: 'events' } as const
export const DRAFTS = process.env.PREVIEW_DRAFTS === '1'

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

/** Interner Pfad ("/about/", "about", "/") → URL mit Sprachpräfix und Basis. Externe Links bleiben unverändert. */
export function href(lang: Lang, link: string): string {
  if (!link) return `${BASE}/${lang === DEFAULT ? '' : lang + '/'}`
  if (/^(https?:|mailto:|tel:|#)/.test(link)) return link
  if (link.startsWith('/uploads/')) return BASE + link
  const [path, hash = ''] = link.split('#')
  const clean = path.replace(/^\/+|\/+$/g, '')
  const parts = [lang === DEFAULT ? '' : lang, clean].filter(Boolean).join('/')
  return `${BASE}/${parts ? parts + '/' : ''}${hash ? '#' + hash : ''}`
}
/** Medienpfad aus dem CMS (/uploads/...) → URL mit Basis. */
export const asset = (p?: string | null) => (!p ? '' : /^https?:/.test(p) ? p : BASE + (p.startsWith('/') ? p : '/' + p))
export const isExternal = (link: string) => /^https?:/.test(link)

export function pick(v: Partial<Record<Lang, string>> | string | undefined | null, lang: Lang): string {
  if (!v) return ''
  if (typeof v === 'string') return v
  return v[lang] || v[DEFAULT] || v.en || v.ru || ''
}

export async function getSite() {
  const [site, nav, ui] = await Promise.all([getEntry('settings', 'site'), getEntry('navigation', 'navigation'), getEntry('ui', 'ui')])
  return { site: site!.data, nav: nav!.data, ui: ui!.data as Record<string, Partial<Record<Lang, string>>> }
}
export const t = (ui: Record<string, Partial<Record<Lang, string>>>, key: string, lang: Lang) => pick(ui[key], lang) || key

type Coll = 'pages' | 'areas' | 'projects' | 'news' | 'events' | 'documents'
export type Localized<C extends Coll> = { slug: string; lang: Lang; fallback: boolean; entry: CollectionEntry<C> }

/** Alle Einträge einer Sammlung in Sprache `lang`; fehlt eine Übersetzung, wird die deutsche Fassung verwendet. */
export async function localized<C extends Coll>(coll: C, lang: Lang): Promise<Localized<C>[]> {
  const all = (await getCollection(coll)) as CollectionEntry<C>[]
  const bySlug = new Map<string, Partial<Record<Lang, CollectionEntry<C>>>>()
  for (const e of all) {
    const [l, ...rest] = e.id.split('/')
    if (!(LANGS as readonly string[]).includes(l)) continue
    if (!(e.data as any).published && !DRAFTS) continue
    const slug = rest.join('/')
    bySlug.set(slug, { ...bySlug.get(slug), [l]: e })
  }
  const out: Localized<C>[] = []
  for (const [slug, v] of bySlug) {
    const own = v[lang]
    const chosen = own || v[DEFAULT] || v.en || v.ru
    if (!chosen) continue
    out.push({ slug, lang: own ? lang : (chosen.id.split('/')[0] as Lang), fallback: !own, entry: chosen })
  }
  return out
}

/** Markdown aus dem CMS → HTML. Interne Links (/about/) erhalten Sprachpräfix und Basis, Medien (/uploads/…) die Basis. */
export async function md(text?: string | null, lang: Lang = DEFAULT): Promise<string> {
  if (!text) return ''
  const html = (await markdownToHtml(text)).html
  return html
    .replace(/(\s(?:src|poster)=")(\/uploads\/[^"]*)"/g, (_m, a, p) => `${a}${asset(p)}"`)
    .replace(/(\shref=")(\/(?!\/)[^"]*)"/g, (_m, a, p) => `${a}${href(lang, p)}"`)
}

export function fmtDate(d: Date | null | undefined, lang: Lang, withTime = false) {
  if (!d) return ''
  const o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }
  if (withTime && (d.getUTCHours() || d.getUTCMinutes())) Object.assign(o, { hour: '2-digit', minute: '2-digit' })
  return new Intl.DateTimeFormat(LOCALES[lang], o).format(d)
}

/** Projekt → Bereich: das CMS speichert den Pfad (src/content/areas/de/ruta-ai.md). */
export const areaSlug = (ref: string) => ref.replace(/^.*\/(?:de|en|ru)\//, '').replace(/\.md$/, '')
