// Läuft beim Build für jede Seite:
// 1) Medienpfade aus Markdown (/uploads/...) erhalten das Basisverzeichnis von GitHub Pages.
// 2) Externe Links bekommen rel="noopener noreferrer".
// 3) Platzhalter [[BITTE ERGÄNZEN: …]] werden sichtbar markiert, damit nichts Unvollständiges übersehen wird.
import { defineMiddleware } from 'astro:middleware'

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

export const onRequest = defineMiddleware(async (_ctx, next) => {
  const res = await next()
  if (!res.headers.get('content-type')?.includes('text/html')) return res
  let html = await res.text()
  if (BASE) html = html.replace(/(\s(?:src|href|poster)=")\/uploads\//g, `$1${BASE}/uploads/`)
  html = html.replace(/<a ([^>]*href="https?:[^"]*"[^>]*)>/g, (m, attrs) => (/\brel=/.test(attrs) ? m : `<a ${attrs} rel="noopener noreferrer">`))
  const i = html.indexOf('<body')
  if (i > -1)
    html = html.slice(0, i) + html.slice(i).replace(/>([^<]*)</g, (_m, text: string) =>
      '>' + text.replace(/\[\[([^\]]{1,300})\]\]/g, '<mark class="todo" title="Platzhalter – im CMS ergänzen">[$1]</mark>') + '<')
  return new Response(html, { status: res.status, headers: res.headers })
})
