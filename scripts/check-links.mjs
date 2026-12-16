// Prüft alle internen Links, Bilder, Skripte und Stylesheets der gebauten Website (dist/).
import fs from 'node:fs'
import path from 'node:path'

const base = (process.env.BASE_PATH || '/').replace(/\/?$/, '/')
const origin = new URL(process.env.SITE_URL || 'http://localhost:4321').origin
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]))
const files = walk('dist')
const html = files.filter((f) => f.endsWith('.html'))
const exists = (p) => fs.existsSync(p) && (fs.statSync(p).isFile() || fs.existsSync(path.join(p, 'index.html')))
const broken = [], external = new Set()
let checked = 0
for (const f of html) {
  const h = fs.readFileSync(f, 'utf8')
  const ids = new Set([...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))
  for (const [, attr, raw] of h.matchAll(/\s(href|src|poster|data-full)="([^"]*)"/g)) {
    let url = raw.replace(/&amp;/g, '&')
    if (url.startsWith(origin + '/')) url = url.slice(origin.length) // eigene absolute Links (canonical, hreflang) prüfen
    if (/^(mailto:|tel:|data:|javascript:)/.test(url)) continue
    if (/^https?:/.test(url)) { external.add(url); continue }
    checked++
    if (url.startsWith('#')) { if (url.length > 1 && !ids.has(decodeURIComponent(url.slice(1)))) broken.push(`${f}: Anker ${url} fehlt`); continue }
    if (!url.startsWith(base)) { broken.push(`${f}: ${attr}="${url}" ohne Basis ${base}`); continue }
    const target = path.join('dist', decodeURIComponent(url.slice(base.length).split(/[?#]/)[0]))
    if (!exists(target)) broken.push(`${f}: ${attr}="${url}" → nicht vorhanden`)
  }
  for (const [, url] of h.matchAll(/url\(([^)]+)\)/g)) if (url.includes('/uploads/') && !exists(path.join('dist', url.replace(/["']/g, '').slice(base.length)))) broken.push(`${f}: CSS-Bild ${url} fehlt`)
}
// Schriftdateien aus fonts.css
const fontsCss = fs.readFileSync('dist/fonts/fonts.css', 'utf8')
for (const [, u] of fontsCss.matchAll(/url\('([^']+)'\)/g)) { checked++; if (!fs.existsSync(path.join('dist/fonts', u))) broken.push(`fonts.css: ${u} fehlt`) }
for (const b of broken) console.error('DEFEKT:', b)
console.log(`Linkprüfung: ${html.length} Seiten, ${checked} interne Verweise geprüft, ${broken.length} defekt; ${external.size} externe Links (nicht abgerufen)`)
if (external.size) console.log('Externe Links:', [...external].join(' '))
process.exit(broken.length ? 1 : 0)
