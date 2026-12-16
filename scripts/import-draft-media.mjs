// Übernimmt Videos und Bilder aus dem bisherigen Entwurf (Netlify) in das Repository und
// veröffentlicht danach die Seite „Arbeiten“ (/showreel/). Läuft im GitHub-Workflow
// „Medien aus dem Entwurf übernehmen“ (manuell starten) oder lokal: node scripts/import-draft-media.mjs
import fs from 'node:fs'
import path from 'node:path'

const BASE = (process.env.DRAFT_URL || 'https://radiant-puffpuff-c10c9d.netlify.app').replace(/\/$/, '')
const files = []
for (let n = 1; n <= 30; n++) {
  const c = `clip-${String(n).padStart(2, '0')}`
  files.push([`assets/${c}.mp4`, `public/uploads/videos/entwurf/${c}.mp4`, 'video/'])
  files.push([`assets/${c}.jpg`, `public/uploads/images/entwurf/${c}.jpg`, 'image/'])
}
for (const f of ['mentor.webp', 'studio-center.png', 'mission-city.webp']) files.push([`assets/${f}`, `public/uploads/images/entwurf/${f}`, 'image/'])
for (const f of ['studio-motion.mp4', 'mission-motion.mp4']) files.push([`assets/${f}`, `public/uploads/videos/entwurf/${f}`, 'video/'])

let ok = 0, bytes = 0
const failed = []
for (const [src, dest, type] of files) {
  try {
    const res = await fetch(`${BASE}/${src}`)
    const ct = res.headers.get('content-type') || ''
    if (!res.ok || !ct.startsWith(type)) throw new Error(`HTTP ${res.status} ${ct}`)
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.length < 100 || buf.length > 50 * 1024 * 1024) throw new Error(`Größe ${buf.length}`)
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    fs.writeFileSync(dest, buf)
    ok++; bytes += buf.length
  } catch (e) { failed.push(`${src}: ${e.message}`) }
}
console.log(`Übernommen: ${ok}/${files.length} Dateien, ${(bytes / 1048576).toFixed(1)} MB`)
for (const f of failed) console.error('FEHLT:', f)
// Seite „Arbeiten“ nur veröffentlichen, wenn alle Videos und Vorschaubilder vorhanden sind
const needed = files.filter(([s]) => s.includes('clip-')).every(([, d]) => fs.existsSync(d))
if (needed) {
  for (const l of ['de', 'en', 'ru']) {
    const p = `src/content/pages/${l}/showreel.md`
    if (fs.existsSync(p)) fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/^published: false$/m, 'published: true'))
  }
  console.log('Seite „Arbeiten“ (/showreel/) ist jetzt veröffentlicht.')
}
process.exit(needed ? 0 : 1)
