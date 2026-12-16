// Wartung: kopiert die selbst gehosteten Schriften (latin, latin-ext, cyrillic) nach public/fonts
// und erzeugt public/fonts/fonts.css. Keine Schrift wird von fremden Servern geladen (DSGVO).
// Aufruf nur nach Schrift-Updates nötig: node scripts/fonts.mjs
import fs from 'node:fs'
import path from 'node:path'
const FONTS = {
  'Inter': 'inter', 'Manrope': 'manrope', 'Onest': 'onest',
  'Source Serif 4': 'source-serif-4', 'Unbounded': 'unbounded', 'JetBrains Mono': 'jetbrains-mono',
}
const SUBSETS = ['latin', 'latin-ext', 'cyrillic']
fs.mkdirSync('public/fonts', { recursive: true })
let css = '/* Generiert von scripts/fonts.mjs – nicht von Hand ändern. */\n'
for (const [family, id] of Object.entries(FONTS)) {
  const dir = `node_modules/@fontsource-variable/${id}`
  const src = fs.readFileSync(`${dir}/wght.css`, 'utf8')
  for (const subset of SUBSETS) {
    const file = `${id}-${subset}-wght-normal.woff2`
    const block = src.split('@font-face').find(b => b.includes(`/${file}`) || b.includes(`files/${file}`))
    const range = block && /unicode-range:\s*([^;]+);/.exec(block)?.[1]
    const weight = block && /font-weight:\s*([^;]+);/.exec(block)?.[1]
    if (!range) throw new Error('unicode-range nicht gefunden: ' + file)
    fs.copyFileSync(path.join(dir, 'files', file), `public/fonts/${file}`)
    css += `@font-face{font-family:'${family}';font-style:normal;font-display:swap;font-weight:${weight};src:url('${file}') format('woff2');unicode-range:${range}}\n`
  }
}
fs.writeFileSync('public/fonts/fonts.css', css)
console.log('fonts ok', Object.keys(FONTS).length * SUBSETS.length, 'files')
