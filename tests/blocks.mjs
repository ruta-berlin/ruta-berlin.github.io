// Testet alle Bausteine (Galerie, Video, Karten …) mit Beispielinhalten aus tests/fixtures,
// in einer Kopie des Projekts – die Beispiele selbst gehören nicht zur Website.
// Aufruf: npm run test:blocks
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execSync } from 'node:child_process'

const src = process.cwd()
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ruta-blocks-'))
fs.cpSync(src, tmp, { recursive: true, filter: (p) => !/[\\/](dist|\.astro|\.git|node_modules)$/.test(p) })
fs.symlinkSync(path.join(src, 'node_modules'), path.join(tmp, 'node_modules'), 'junction')
fs.cpSync(path.join(src, 'tests/fixtures/content'), path.join(tmp, 'src/content'), { recursive: true })
fs.cpSync(path.join(src, 'tests/fixtures/uploads'), path.join(tmp, 'public/uploads'), { recursive: true })
const env = { ...process.env, PREVIEW_DRAFTS: '1', ASTRO_TELEMETRY_DISABLED: '1' }
try {
  execSync('npx astro build', { cwd: tmp, env, stdio: ['ignore', 'ignore', 'inherit'] })
  execSync(`node ${JSON.stringify(path.join(src, 'tests/e2e.mjs'))}`, { cwd: tmp, env, stdio: 'inherit' })
} finally {
  fs.rmSync(tmp, { recursive: true, force: true })
}
