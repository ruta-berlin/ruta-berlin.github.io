// Menüpunkte: verborgene Einträge und Links auf nicht (mehr) vorhandene interne Seiten werden ausgeblendet,
// damit ein gelöschter oder deaktivierter Bereich nie zu einem toten Link führt.
import { getEntry } from 'astro:content'
import { localized, type Lang } from './site'

const MODULES = ['areas', 'projects', 'news', 'events', 'documents'] as const

export async function enabledModules() {
  const site = (await getEntry('settings', 'site'))!.data
  return new Set(MODULES.filter((m) => site.modules[m]))
}

export async function pageSlugs(lang: Lang) {
  const mods = await enabledModules()
  return new Set((await localized('pages', lang)).map((p) => p.slug).filter((s) => !(MODULES as readonly string[]).includes(s) || mods.has(s as any)))
}

export async function visibleLinks<T extends { link: string; visible: boolean }>(items: T[], lang: Lang): Promise<T[]> {
  const pages = await pageSlugs(lang)
  return items.filter((i) => {
    if (!i.visible) return false
    if (/^(https?:|mailto:|tel:|#)/.test(i.link)) return true
    const slug = i.link.split('#')[0].replace(/^\/+|\/+$/g, '')
    return slug === '' || pages.has(slug)
  })
}
