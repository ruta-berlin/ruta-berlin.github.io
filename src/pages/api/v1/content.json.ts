// Maschinenlesbare, öffentliche Übersicht aller veröffentlichten Inhalte – Lesezugriff für Agenten ohne Zugangsschlüssel.
// Enthält nur, was ohnehin öffentlich auf der Website steht (keine Entwürfe).
import type { APIRoute } from 'astro'
import { getCollection } from 'astro:content'
import { LANGS, DEFAULT, DETAIL, href, getSite } from '../../../lib/site'
import { enabledModules } from '../../../lib/links'

export const GET: APIRoute = async ({ site: origin }) => {
  const { site, nav } = await getSite()
  const mods = await enabledModules()
  const abs = (p: string) => new URL(p, origin).href
  const collections: Record<string, any[]> = {}
  const missing: { collection: string; slug: string; languages: string[] }[] = []
  for (const coll of ['pages', 'areas', 'projects', 'news', 'events', 'documents'] as const) {
    const all = (await getCollection(coll)).filter((e: any) => e.data.published)
    const by = new Map<string, Record<string, any>>()
    for (const e of all) { const [l, ...r] = e.id.split('/'); const s = r.join('/'); by.set(s, { ...by.get(s), [l]: e }) }
    collections[coll] = [...by].map(([slug, v]) => {
      const lack = LANGS.filter((l) => !v[l])
      if (lack.length) missing.push({ collection: coll, slug, languages: lack })
      const link = coll === 'pages' ? `/${slug === 'index' ? '' : slug}` : coll === 'documents' ? '' : `/${(DETAIL as any)[coll]}/${slug}`
      return {
        slug,
        source: Object.fromEntries(Object.keys(v).map((l) => [l, `src/content/${coll}/${l}/${slug}.md`])),
        url: link ? Object.fromEntries(LANGS.map((l) => [l, abs(href(l, link))])) : null,
        data: Object.fromEntries(Object.entries(v).map(([l, e]: any) => [l, { ...e.data, words: (e.body || '').split(/\s+/).filter(Boolean).length }])),
      }
    })
  }
  const body = {
    format: 'ruta-content/1',
    generated: new Date().toISOString(),
    languages: LANGS, default_language: DEFAULT,
    modules: [...mods],
    site: { name: site.name, tagline: site.tagline, description: site.description },
    navigation: nav,
    collections,
    missing_translations: missing,
    write_access: 'Nur über Pull Requests mit Freigabe des Inhabers – Regeln in agent/policy.json',
  }
  return new Response(JSON.stringify(body, null, 2), { headers: { 'content-type': 'application/json; charset=utf-8' } })
}
