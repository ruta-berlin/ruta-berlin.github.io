// Inhaltsprüfung nach dem Build. Fehler (Exit 1) nur bei echten Defekten; Hinweise blockieren nichts.
//   node scripts/check-content.mjs           → Hinweise auf Platzhalter und fehlende Übersetzungen
//   node scripts/check-content.mjs --launch  → vor dem offiziellen Start: Platzhalter sind dann Fehler
import fs from 'node:fs'
import path from 'node:path'

const launch = process.argv.includes('--launch')
const errors = [], notes = []
const C = 'src/content'
const LANGS = ['de', 'en', 'ru']

// 1. Platzhalter in Inhalten
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]))
for (const f of walk(C)) {
  const n = (fs.readFileSync(f, 'utf8').match(/\[\[[^\]]+\]\]/g) || []).length
  if (n) (launch ? errors : notes).push(`${f}: ${n} Platzhalter [[…]] noch nicht ergänzt`)
}
// 2. Pflichtseiten
for (const p of ['impressum', 'privacy']) if (!fs.existsSync(`${C}/pages/de/${p}.md`)) errors.push(`Pflichtseite fehlt: ${C}/pages/de/${p}.md`)
// 3. Fehlende Übersetzungen (werden auf der Website im Original angezeigt)
for (const coll of ['pages', 'areas', 'projects', 'news', 'events', 'documents']) {
  const slugs = new Set(LANGS.flatMap((l) => (fs.existsSync(`${C}/${coll}/${l}`) ? fs.readdirSync(`${C}/${coll}/${l}`) : [])))
  for (const s of slugs) {
    const missing = LANGS.filter((l) => !fs.existsSync(`${C}/${coll}/${l}/${s}`))
    if (missing.length) notes.push(`Übersetzung fehlt (${missing.join(', ')}): ${coll}/${s}`)
  }
}
// 4. Kontaktdaten
const site = JSON.parse(fs.readFileSync(`${C}/settings/site.json`, 'utf8'))
if (!site.contact?.email) (launch ? errors : notes).push('Einstellungen: keine Kontakt-E-Mail eingetragen')
// 5. Hochgeladene SVG-Dateien dürfen keine Skripte enthalten (direkt aufgerufen gilt die CSP der Seiten nicht)
for (const d of ['public', 'dist']) if (fs.existsSync(d)) for (const f of walk(d).filter((f) => /\.svg$/i.test(f))) {
  if (/<script|\bon\w+\s*=|javascript:|<foreignObject/i.test(fs.readFileSync(f, 'utf8'))) errors.push(`${f}: SVG mit Skript oder Ereignis-Attribut`)
}
// 6. Gebaute Website: keine Inline-Skripte (Content-Security-Policy), keine fremden Schriften/Tracker
if (fs.existsSync('dist')) {
  for (const f of walk('dist').filter((f) => f.endsWith('.html'))) {
    const h = fs.readFileSync(f, 'utf8')
    if (/<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>/.test(h)) errors.push(`${f}: Inline-Skript (wird durch CSP blockiert)`)
    if (/fonts\.googleapis|fonts\.gstatic|google-analytics|googletagmanager|facebook\.net/.test(h)) errors.push(`${f}: externer Dienst eingebunden (DSGVO)`)
  }
} else errors.push('dist/ fehlt – zuerst npm run build')

for (const n of notes) console.log('Hinweis:', n)
for (const e of errors) console.error('FEHLER:', e)
console.log(`\nInhaltsprüfung: ${errors.length} Fehler, ${notes.length} Hinweise${launch ? ' (Startprüfung)' : ''}`)
process.exit(errors.length ? 1 : 0)
