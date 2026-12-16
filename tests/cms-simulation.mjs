// Simuliert Speicherungen aus Pages CMS (Dateien im Format, das das CMS schreibt) in einer Kopie des Projekts,
// baut die Website neu und prüft das Ergebnis. Aufruf: npm run test:cms
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execSync } from 'node:child_process'

const src = process.cwd()
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ruta-cms-'))
fs.cpSync(src, tmp, { recursive: true, filter: (p) => !/[\\/](dist|\.astro|\.git)$/.test(p) && !p.includes(`${path.sep}node_modules${path.sep}`) && !p.endsWith(`${path.sep}node_modules`) })
fs.symlinkSync(path.join(src, 'node_modules'), path.join(tmp, 'node_modules'), 'junction')
const W = (f, s) => { fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true }); fs.writeFileSync(path.join(tmp, f), s) }
const R = (f) => fs.readFileSync(path.join(tmp, f), 'utf8')
const J = (f) => JSON.parse(R(f))
const results = []
const check = (name, pass, info = '') => { results.push(pass); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${pass || !info ? '' : ' — ' + info}`) }

// 1. Neue Meldung DE + EN, neuer Termin, Bild-Upload
W('public/uploads/images/team-foto.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>')
W('src/content/news/de/2026-12-20-erster-workshop.md', `---\ntitle: Erster Workshop\ndate: 2026-12-20\nsummary: Kurzfassung DE\ncover: /uploads/images/team-foto.svg\npublished: true\n---\nText mit [Link](/contact/) und ![Bild](/uploads/images/team-foto.svg)\n`)
W('src/content/news/en/2026-12-20-erster-workshop.md', `---\ntitle: First workshop\ndate: 2026-12-20\nsummary: Summary EN\ncover: /uploads/images/team-foto.svg\npublished: true\n---\nEnglish text\n`)
W('src/content/events/de/sommerfest.md', `---\ntitle: Sommerfest\nstart: '2099-06-20T18:00'\nend: ''\nlocation: Berlin-Mitte\nonline: ''\nregistration: https://example.org/anmeldung\nsummary: Test\ncover: ''\npublished: true\n---\n`)
// 2. Gestaltung: Akzentfarbe, Schrift, Logo-Text, Kontakt, soziale Kanäle, Termine-Modul aus
const site = J('src/content/settings/site.json')
site.theme.accent = '#ff5a36'; site.theme.heading_font = 'Unbounded'; site.theme.corners = 'round'
site.contact.email = 'kontakt@example.org'; site.social = [{ platform: 'Instagram', url: 'https://instagram.com/example' }]
site.modules.events = false
site.tagline.de = 'Neuer Slogan'
W('src/content/settings/site.json', JSON.stringify(site, null, 2))
// 3. Startseite: Bausteine umsortieren und einen ausblenden
const home = R('src/content/pages/de/index.md')
const [, fm, body] = home.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
const yaml = await import('js-yaml').then((m) => m.default || m).catch(() => null)
let homeOk = false
if (yaml) {
  const d = yaml.load(fm)
  d.sections = [d.sections[2], d.sections[0], ...d.sections.slice(3), { ...d.sections[1], hidden: true }]
  W('src/content/pages/de/index.md', `---\n${yaml.dump(d)}---\n${body}`)
  homeOk = true
}
// 4. Neue Seite + Menüeintrag, Menüpunkt ausblenden
W('src/content/pages/de/team.md', `---\ntitle: Team\ndescription: Unser Team\npublished: true\nsections:\n  - _block: text\n    heading: Wer wir sind\n    body: Text **fett**\n    tone: tint\nseo:\n  title: Team von RUTA\n  image: ''\n  noindex: false\n---\n`)
const nav = J('src/content/settings/navigation.json')
nav.main.push({ label: { de: 'Team', en: 'Team', ru: 'Команда' }, link: '/team/', visible: true })
nav.main.find((i) => i.link === '/volunteer/').visible = false
W('src/content/settings/navigation.json', JSON.stringify(nav, null, 2))
// 5. Oberflächentext ändern
const ui = J('src/content/settings/ui.json'); ui.read_more.ru = 'Читать дальше'; W('src/content/settings/ui.json', JSON.stringify(ui, null, 2))

execSync('npx astro build', { cwd: tmp, stdio: 'pipe', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', BASE_PATH: '/ruta', SITE_URL: 'https://example.github.io' } })
const D = (f) => fs.readFileSync(path.join(tmp, 'dist', f), 'utf8')
const ex = (f) => fs.existsSync(path.join(tmp, 'dist', f))
const idx = D('index.html')

check('Neue Meldung DE erscheint mit Bild, Link mit Basis und Sprachpräfix', ex('news/2026-12-20-erster-workshop/index.html') && D('news/2026-12-20-erster-workshop/index.html').includes('src="/ruta/uploads/images/team-foto.svg"') && D('news/2026-12-20-erster-workshop/index.html').includes('href="/ruta/contact/"'))
check('Englische Fassung wird verwendet, russische fällt auf Deutsch zurück', D('en/news/2026-12-20-erster-workshop/index.html').includes('First workshop') && D('ru/news/2026-12-20-erster-workshop/index.html').includes('Erster Workshop') && D('ru/news/2026-12-20-erster-workshop/index.html').includes('class="notice"'))
check('Meldung auf der Startseite gelistet', idx.includes('Erster Workshop'))
check('Farbe, Schrift und Ecken aus den Einstellungen', idx.includes('--accent:#ff5a36') && idx.includes("--font-heading:'Unbounded'") && idx.includes('--radius:22px'))
check('Kontakt und Kanäle aus den Einstellungen', D('contact/index.html').includes('mailto:kontakt@example.org') && D('contact/index.html').includes('https://instagram.com/example'))
check('Modul „Termine“ aus: keine Terminseiten, kein Menüpunkt, keine Terminliste', !ex('events/index.html') && !ex('events/sommerfest/index.html') && !idx.includes('href="/ruta/events/"') && !idx.includes('Sommerfest'))
check('Bausteine umsortiert und ausgeblendeter Baustein fehlt', homeOk && idx.indexOf('class="hero') > idx.indexOf('RUTA Robotics') && !idx.includes('Eine offene Organisation für Lernen'))
check('Neue Seite mit SEO-Titel und neuer Menüpunkt; ausgeblendeter Menüpunkt fehlt', ex('team/index.html') && D('team/index.html').includes('<title>Team von RUTA · RUTA</title>') && idx.includes('href="/ruta/team/"') && !D('about/index.html').match(/class="nav"[\s\S]*?href="\/ruta\/volunteer\/"[\s\S]*?<\/nav>/))
check('Slogan und Oberflächentext geändert', idx.includes('Neuer Slogan') && R('src/content/settings/ui.json').includes('Читать дальше'))

// 6. Fehlerhafte Speicherung bricht den Build ab (Website bleibt unverändert online)
W('src/content/news/de/kaputt.md', '---\ntitle: Ohne Datum\npublished: true\n---\n')
let failed = false
try { execSync('npx astro build', { cwd: tmp, stdio: 'pipe', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } }) } catch (e) { failed = /date/i.test(String(e.stdout) + String(e.stderr)) }
check('Ungültiger Inhalt (Pflichtdatum fehlt) stoppt den Build mit verständlicher Meldung', failed)

fs.rmSync(tmp, { recursive: true, force: true })
const bad = results.filter((r) => !r).length
console.log(`\nCMS-Simulation: ${results.length - bad}/${results.length} bestanden`)
process.exit(bad ? 1 : 0)
