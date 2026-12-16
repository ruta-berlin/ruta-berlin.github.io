// Macht einen Build (mit BASE_PATH=/) ohne Server lesbar: alle internen Pfade werden relativ
// und Verzeichnis-Links zeigen auf index.html. Nur für Offline-Vorschauen, nicht für GitHub Pages.
// Aufruf: BASE_PATH=/ npm run build && node scripts/preview-relative.mjs dist preview
import fs from 'node:fs'
import path from 'node:path'
const [src = 'dist', out = 'preview'] = process.argv.slice(2)
fs.rmSync(out, { recursive: true, force: true })
fs.cpSync(src, out, { recursive: true })
// Manche Hosts reservieren Namen mit „_“: Astro-Ordner umbenennen
if (fs.existsSync(path.join(out, '_astro'))) fs.renameSync(path.join(out, '_astro'), path.join(out, 'astro'))
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]))
for (const f of walk(out).filter((f) => f.endsWith('.html'))) {
  const dir = path.dirname(path.relative(out, f))
  const rel = (p) => {
    const [clean, hash = ''] = p.split('#')
    let target = clean.replace(/^\//, '')
    if (target === '' || target.endsWith('/')) target += 'index.html'
    let r = path.posix.relative(dir === '.' ? '' : dir.split(path.sep).join('/'), target) || 'index.html'
    return r + (hash ? '#' + hash : '')
  }
  let h = fs.readFileSync(f, 'utf8')
  h = h.replace(/(\s(?:href|src|poster|data-full|data-video|data-embed)=")(\/(?!\/)[^"]*)"/g, (_m, a, p) => `${a}${rel(p)}"`)
  fs.writeFileSync(f, h.replaceAll('_astro/', 'astro/'))
}
console.log('Offline-Vorschau:', out)
