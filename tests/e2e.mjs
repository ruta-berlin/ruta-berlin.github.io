// Browser-Tests für die gebaute Website (dist/). Aufruf: npm run test:e2e
// Prüft alle Seiten in Desktop- und Handy-Breite: Fehler, CSP, Überlauf, Überschriften, Sprache, Menü,
// Sprachwechsel, Video-Einwilligung, Galerie, Tastaturbedienung, fremde Verbindungen und Barrierefreiheit (axe).
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import { createRequire } from 'node:module'
import { chromium } from 'playwright'

const require = createRequire(import.meta.url)
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
const BASE = (process.env.BASE_PATH || '/').replace(/\/?$/, '/')
const PORT = 4499
const ORIGIN = `http://127.0.0.1:${PORT}`
const results = []
const ok = (name, pass, info = '') => { results.push({ name, pass, info }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${info ? ' — ' + info : ''}`) }

// Kleiner statischer Server wie GitHub Pages (Unterverzeichnis BASE, index.html, 404.html)
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.xml': 'application/xml', '.txt': 'text/plain', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.pdf': 'application/pdf' }
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, ORIGIN).pathname)
  if (!p.startsWith(BASE)) { res.writeHead(404); return res.end() }
  let f = path.join('dist', p.slice(BASE.length))
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html')
  if (!fs.existsSync(f)) { res.writeHead(404, { 'content-type': types['.html'] }); return res.end(fs.readFileSync('dist/404.html')) }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' })
  res.end(fs.readFileSync(f))
}).listen(PORT)

const pages = fs.readFileSync('dist/sitemap-0.xml', 'utf8').match(/<loc>[^<]+<\/loc>/g).map((l) => new URL(l.slice(5, -6)).pathname)
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {})

async function sweep(label, viewport) {
  const ctx = await browser.newContext({ viewport })
  const page = await ctx.newPage()
  const bad = []
  for (const p of pages) {
    const errs = [], foreign = []
    page.removeAllListeners('console'); page.removeAllListeners('pageerror'); page.removeAllListeners('request')
    page.on('console', (m) => m.type() === 'error' && errs.push(m.text()))
    page.on('pageerror', (e) => errs.push(e.message))
    page.on('request', (r) => { if (!r.url().startsWith(ORIGIN)) foreign.push(r.url()) })
    const res = await page.goto(ORIGIN + p, { waitUntil: 'networkidle' })
    const info = await page.evaluate(() => ({
      lang: document.documentElement.lang, h1: document.querySelectorAll('h1').length, title: document.title,
      overflow: document.documentElement.scrollWidth - innerWidth,
      imgsNoAlt: [...document.images].filter((i) => !i.hasAttribute('alt')).length,
    }))
    const expLang = p.startsWith(BASE + 'en/') ? 'en' : p.startsWith(BASE + 'ru/') ? 'ru' : 'de'
    const problems = []
    if (res.status() !== 200) problems.push('HTTP ' + res.status())
    if (errs.length) problems.push('Konsole: ' + errs.join(' | '))
    if (foreign.length) problems.push('fremde Verbindung: ' + foreign.join(' '))
    if (info.lang !== expLang) problems.push(`lang=${info.lang}`)
    if (info.h1 !== 1) problems.push(`${info.h1}× h1`)
    if (!info.title) problems.push('kein Titel')
    if (info.overflow > 1) problems.push(`horizontaler Überlauf ${info.overflow}px`)
    if (info.imgsNoAlt) problems.push(`${info.imgsNoAlt} Bilder ohne alt`)
    if (problems.length) bad.push(`${p}: ${problems.join('; ')}`)
  }
  ok(`${label}: ${pages.length} Seiten ohne Fehler, CSP-Verstöße, fremde Verbindungen, Überlauf; je 1×h1, korrekte Sprache`, bad.length === 0, bad.slice(0, 8).join('\n   '))
  await ctx.close()
}

await sweep('Desktop 1440px', { width: 1440, height: 900 })
await sweep('Handy 390px', { width: 390, height: 844 })
await sweep('Tablet 820px', { width: 820, height: 1180 })

// Sprachwechsel
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.goto(`${ORIGIN}${BASE}about/`)
  await page.click('.site-header .lang a[hreflang="en"]')
  const en = await page.evaluate(() => [location.pathname, document.documentElement.lang, document.querySelector('h1').textContent])
  await page.click('.site-header .lang a[hreflang="ru"]')
  const ru = await page.evaluate(() => [location.pathname, document.documentElement.lang, document.querySelector('.nav a').textContent])
  await page.click('.site-header .lang a[hreflang="de"]')
  const de = await page.evaluate(() => location.pathname)
  ok('Sprachwechsel DE → EN → RU → DE bleibt auf derselben Seite', en[0] === `${BASE}en/about/` && en[1] === 'en' && ru[0] === `${BASE}ru/about/` && ru[1] === 'ru' && de === `${BASE}about/`, `${en.join(' ')} | ${ru.join(' ')} | ${de}`)
  await page.goto(`${ORIGIN}${BASE}en/impressum/`)
  const fb = await page.evaluate(() => [document.querySelector('main').lang, !!document.querySelector('.notice')])
  ok('Fehlende Übersetzung: Original mit Hinweis und lang-Attribut', fb[0] === 'de' && fb[1], fb.join(' '))
  await page.close()
}

// Mobiles Menü und Tastatur
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await page.goto(`${ORIGIN}${BASE}`)
  const before = await page.isVisible('.nav a')
  await page.click('.menu-btn')
  const open = await page.evaluate(() => document.querySelector('.menu-btn').getAttribute('aria-expanded'))
  await page.waitForTimeout(400)
  const visible = await page.isVisible('.nav a')
  await page.keyboard.press('Escape')
  const closed = await page.evaluate(() => document.querySelector('.menu-btn').getAttribute('aria-expanded'))
  await page.click('.menu-btn'); await page.waitForTimeout(400)
  await page.click('.nav a >> nth=1')
  await page.waitForLoadState()
  ok('Handy-Menü öffnet, schließt mit Esc und navigiert', !before && open === 'true' && visible && closed === 'false' && page.url().endsWith('/areas/'), `${before} ${open} ${visible} ${closed} ${page.url()}`)
  await page.goto(`${ORIGIN}${BASE}`)
  await page.keyboard.press('Tab')
  const skip = await page.evaluate(() => document.activeElement.className)
  await page.keyboard.press('Enter')
  ok('Tastatur: erster Tab-Stopp ist „Zum Inhalt springen“', skip === 'skip', skip)
  await page.close()
}

// Video-Einwilligung und Galerie (Baustein-Seite, nur im Entwurfs-Build vorhanden)
if (pages.includes(`${BASE}bausteine/`)) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const yt = []
  page.on('request', (r) => r.url().includes('youtube') && yt.push(r.url()))
  await page.route('**/*youtube-nocookie.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>stub</p>' }))
  await page.goto(`${ORIGIN}${BASE}bausteine/`, { waitUntil: 'networkidle' })
  const before = await page.locator('.video iframe').count()
  const ytBefore = yt.length
  await page.click('.video .play')
  await page.waitForTimeout(300)
  const src = await page.locator('.video iframe').first().getAttribute('src')
  ok('YouTube erst nach Klick (vorher 0 Anfragen, danach youtube-nocookie)', before === 0 && ytBefore === 0 && src.startsWith('https://www.youtube-nocookie.com/embed/'), `${before} ${ytBefore} ${src}`)
  const vid = await page.evaluate(async () => { const v = document.querySelector('video'); v.muted = true; await v.play().catch(() => {}); await new Promise((r) => setTimeout(r, 600)); return [v.readyState, v.currentTime > 0, v.videoWidth] })
  ok('Eigene Videodatei lädt und spielt', vid[0] >= 2 && vid[2] > 0, vid.join(' '))
  await page.click('.gallery button >> nth=1')
  const o1 = await page.evaluate(() => [document.querySelector('.lightbox').open, document.querySelector('.lightbox img').getAttribute('src')])
  await page.keyboard.press('ArrowRight')
  const o2 = await page.evaluate(() => document.querySelector('.lightbox img').getAttribute('src'))
  await page.keyboard.press('Escape')
  const o3 = await page.evaluate(() => document.querySelector('.lightbox').open)
  ok('Galerie: öffnen, weiterblättern, mit Esc schließen', o1[0] && o2 !== o1[1] && !o3, `${o1.join(' ')} → ${o2} ${o3}`)
  await page.close()
}

// Videogalerie (nur wenn die Seite „Arbeiten“ veröffentlicht ist)
if (pages.includes(`${BASE}showreel/`) && fs.readFileSync('dist/showreel/index.html', 'utf8').includes('reel-item')) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.goto(`${ORIGIN}${BASE}showreel/`, { waitUntil: 'networkidle' })
  const n = await page.locator('.reel-item').count()
  await page.click('.reel-item >> nth=0')
  await page.waitForTimeout(800)
  const st = await page.evaluate(() => { const v = document.querySelector('.videobox video'); return [document.querySelector('.videobox').open, v.getAttribute('src'), v.readyState] })
  await page.keyboard.press('Escape')
  const after = await page.evaluate(() => [document.querySelector('.videobox').open, document.querySelector('.videobox video').getAttribute('src')])
  ok(`Videogalerie: ${n} Videos, Wiedergabe im Fenster, Esc stoppt und schließt`, n > 0 && st[0] && st[1]?.endsWith('.mp4') && st[2] >= 1 && !after[0] && !after[1], `${n} ${st.join(' ')} → ${after.join(' ')}`)
  await page.close()
}

// Barrierefreiheit (axe-core, WCAG 2.2 A/AA) auf repräsentativen Seiten
{
  const ctx = await browser.newContext({ bypassCSP: true })
  const sample = [...new Set([`${BASE}`, `${BASE}about/`, `${BASE}areas/`, `${BASE}areas/media/`, `${BASE}events/`, `${BASE}contact/`, `${BASE}impressum/`, `${BASE}en/`, `${BASE}ru/volunteer/`, `${BASE}bausteine/`, `${BASE}projects/beispielprojekt/`, `${BASE}showreel/`, `${BASE}areas/academy/`].filter((p) => pages.includes(p)))]
  const all = []
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const page = await ctx.newPage({ viewport: vp })
    await page.setViewportSize(vp)
    for (const p of sample) {
      await page.goto(ORIGIN + p, { waitUntil: 'networkidle' })
      await page.evaluate(() => document.querySelectorAll('.reveal').forEach((e) => e.classList.add('in')))
      await page.waitForTimeout(1000)
      await page.addScriptTag({ content: AXE })
      const r = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }))
      for (const v of r.violations) all.push(`${vp.width}px ${p}: ${v.id} (${v.impact}) ×${v.nodes.length} – ${v.nodes[0].target.join(' ')}`)
    }
    await page.close()
  }
  ok(`Barrierefreiheit axe WCAG 2.2 AA: ${sample.length} Seiten × 2 Breiten`, all.length === 0, all.slice(0, 12).join('\n   '))
  await ctx.close()
}

await browser.close(); server.close()
const failed = results.filter((r) => !r.pass).length
console.log(`\nE2E: ${results.length - failed}/${results.length} bestanden`)
process.exit(failed ? 1 : 0)
