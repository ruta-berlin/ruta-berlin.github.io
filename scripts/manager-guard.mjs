// Schutzregeln für jeden Pull Request – unabhängig vom Zweignamen und vom Absender.
// Läuft in .github/workflows/guard.yml über pull_request_target: Skript und agent/policy.json stammen
// immer aus dem Hauptzweig, nie aus dem Pull Request. Ein Pull Request kann die Prüfung also nicht
// abschwächen; Änderungen an Prüfung, Workflows oder Code sind Verstöße und brauchen den Inhaber.
// Aufruf: node scripts/manager-guard.mjs <basis-commit> <kopf-commit>
// Liest den Kopf-Commit nur als Daten (git diff/show), führt aus ihm nichts aus.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const policy = JSON.parse(fs.readFileSync(path.join(root, 'agent/policy.json'), 'utf8'))
const [base, head] = process.argv.slice(2)
const isRev = (r) => typeof r === 'string' && /^[0-9a-f]{40}$|^[A-Za-z0-9_./-]+$/.test(r) && !r.startsWith('-')
if (!isRev(base) || !isRev(head)) { console.error('Aufruf: node scripts/manager-guard.mjs <basis> <kopf>'); process.exit(2) }

const glob = (g) => new RegExp('^' + g.split('**').map((p) => p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')).join('.*') + '$')
const match = (list, f) => list.some((g) => glob(g).test(f))
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 256 << 20 })

// --raw -z: Dateimodi und Pfade exakt (auch mit Sonderzeichen); Format ":altmodus neumodus altsha neusha status\0pfad\0"
const raw = git('diff', '--raw', '-z', '--no-renames', '--no-ext-diff', `${base}...${head}`).split('\0')
const changes = []
for (let i = 0; i + 1 < raw.length; i += 2) {
  if (!raw[i]) break
  const [, , mode, , , s] = raw[i].match(/^:(\d+) (\d+) (\w+) (\w+) (\w)/) || []
  changes.push({ mode, s, f: raw[i + 1] })
}
const errors = [], notes = []
if (changes.length > policy.max_changed_files) errors.push(`${changes.length} Dateien geändert (max. ${policy.max_changed_files})`)
const secrets = policy.secret_patterns.map((p) => new RegExp(p))
const personal = policy.personal_data_hint_patterns.map((p) => new RegExp(p, 'i'))
for (const { mode, s, f } of changes) {
  if (match(policy.owner_only_paths, f)) { errors.push(`${f}: nur der Inhaber darf diese Datei ändern`); continue }
  if (!match(policy.allowed_paths, f)) { errors.push(`${f}: Pfad nicht freigegeben`); continue }
  if (s === 'D') { if (!match(policy.forbid_deletions_outside, f)) errors.push(`${f}: Löschen von Inhalten nur durch den Inhaber`); continue }
  if (mode !== '100644') { errors.push(`${f}: nur normale Dateien erlaubt (Modus ${mode}: Verknüpfung, Untermodul oder ausführbar)`); continue }
  const size = Number(git('cat-file', '-s', `${head}:${f}`).trim())
  if (size > policy.max_file_bytes) errors.push(`${f}: ${size} Bytes (max. ${policy.max_file_bytes})`)
  if (/\.(md|json|ya?ml|txt|svg|csv)$/i.test(f)) {
    const text = git('show', `${head}:${f}`)
    for (const r of secrets) if (r.test(text)) errors.push(`${f}: sieht nach Zugangsschlüssel aus (${r.source.slice(0, 18)}…)`)
    if (/\.svg$/i.test(f) && /<script|\bon\w+\s*=|javascript:|<foreignObject/i.test(text)) errors.push(`${f}: SVG mit Skript oder Ereignis-Attribut`)
    for (const r of personal) if (r.test(text)) notes.push(`${f}: mögliche personenbezogene Daten – bitte prüfen`)
  }
}
for (const n of notes) console.log('Hinweis:', n)
for (const e of errors) console.error('VERSTOSS:', e)
console.log(`Schutzregeln: ${changes.length} Dateien, ${errors.length} Verstöße, ${notes.length} Hinweise`)
process.exit(errors.length ? 1 : 0)
