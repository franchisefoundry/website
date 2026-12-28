// Checks the live portal and database the way a stranger would. Reads only: no sign-ins, no forms, no guessing.
// Never prints what it finds in a record, only that it could be read.
// Run from the repo root: node .claude/agents/security-check.mjs
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const PORTAL = 'https://portal.franchisefoundry.co.uk'
const SITE = 'https://franchisefoundry.co.uk'
const bad = [], unsure = []
let passed = 0
const check = (ok, what) => { if (ok) passed++; else bad.push(what) }
const get = (url, options = {}) => fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20_000), ...options })
const attempt = async (what, work) => { try { await work() } catch (err) { unsure.push(`${what}: ${err.message}`) } }

function filesIn(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(f =>
    f.name === 'node_modules' || f.name.startsWith('.') ? [] : f.isDirectory() ? filesIn(join(dir, f.name)) : [join(dir, f.name)])
}
const code = filesIn('portal').filter(f => /\.tsx?$/.test(f))
const source = code.map(f => readFileSync(f, 'utf8')).join('\n')
const names = pattern => [...new Set([...source.matchAll(pattern)].map(m => m[1]))].sort()

// 1. What the live pages hand to every visitor: no keys in it.
let anon, database
await attempt('Live code', async () => {
  const scripts = new Set()
  for (const page of ['/login', '/get-matched', '/privacy']) {
    const html = await (await get(PORTAL + page)).text()
    for (const [, src] of html.matchAll(/src="(\/_next\/static\/[^"]+\.js)[^"]*"/g)) scripts.add(src)
  }
  const js = (await Promise.all([...scripts].map(async s => (await get(PORTAL + s)).text()))).join('\n')
  if (!scripts.size) throw new Error('no scripts found on the pages')
  for (const [token] of js.matchAll(/eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/g)) {
    const { role } = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString())
    if (role === 'anon') anon = token
    check(role !== 'service_role', 'The master database key is in the live code')
  }
  anon ??= js.match(/sb_publishable_[\w-]+/)?.[0]
  database = js.match(/https:\/\/[a-z]{20}\.supabase\.co/)?.[0]
  for (const [name, pattern] of [['Supabase', /sb_secret_\w+/], ['Anthropic', /sk-ant-[\w-]{20}/], ['Resend', /\bre_[A-Za-z0-9]{8,}_\w{10}/], ['Private', /BEGIN (RSA |EC )?PRIVATE KEY/]]) {
    check(!pattern.test(js), `${name} key in the live code`)
  }
})

// 2. A stranger with the public key: every table, every private file store.
if (anon && database) {
  const stranger = { apikey: anon, authorization: `Bearer ${anon}` }
  const buckets = names(/storage(?:\s*\n?\s*)\.from\('([\w-]+)'\)/g)
  const tables = [...new Set([...names(/\.from\('([a-z_]+)'\)/g), 'security_events', 'account_locks', 'portal_state'])].filter(t => !buckets.includes(t))
  await Promise.all(tables.map(t => attempt(`Table ${t}`, async () => {
    const res = await get(`${database}/rest/v1/${t}?select=*&limit=1`, { headers: stranger })
    if (res.status >= 500) throw new Error(`answered ${res.status}`)
    check(!(res.ok && (await res.json()).length), `A stranger can read the ${t} table`)
  })))
  await Promise.all(['franchisee-documents', 'documents', 'partner-applications'].map(b => attempt(`Files ${b}`, async () => {
    const res = await get(`${database}/storage/v1/object/list/${b}`, {
      method: 'POST', headers: { ...stranger, 'content-type': 'application/json' }, body: JSON.stringify({ prefix: '', limit: 1 }),
    })
    if (res.status >= 500) throw new Error(`answered ${res.status}`)
    check(!(res.ok && (await res.json()).length), `A stranger can list files in ${b}`)
  })))
} else unsure.push('Tables and files: the public key was not found in the live code')

// 3. Portal pages and admin addresses send a stranger away.
const adminRoutes = code.filter(f => /app\/api\/admin\/.*route\.ts$/.test(f) && /export async function GET/.test(readFileSync(f, 'utf8')))
  .map(f => f.replace('portal/app', '').replace('/route.ts', '').replace(/\[\w+\]/g, '00000000-0000-0000-0000-000000000000'))
await Promise.all(['/admin', '/admin/leads', '/admin/franchisees', '/admin/security', '/franchisee', '/franchisor', '/introducer', ...adminRoutes].map(p => attempt(p, async () => {
  const res = await get(PORTAL + p)
  if (res.status >= 500) throw new Error(`answered ${res.status}`)
  check([401, 403].includes(res.status) || /\/(login|closed)/.test(res.headers.get('location') ?? ''), `${p} answered a stranger with ${res.status}`)
})))
for (const p of ['/api/security/alarms', '/api/cron/foundry-sla']) await attempt(p, async () => {
  check((await get(PORTAL + p, { method: 'POST' })).status === 401, `${p} didn't refuse a stranger`)
})

// 4. Browser protections are still switched on, and working files aren't public.
await attempt('Protections', async () => {
  for (const base of [PORTAL + '/login', SITE + '/']) {
    const { headers } = await get(base)
    for (const h of ['strict-transport-security', 'x-content-type-options', ...(base.startsWith(PORTAL) ? ['content-security-policy'] : [])]) check(headers.has(h), `${base} is missing ${h}`)
  }
})
await Promise.all(['/.env', '/.git/config', '/portal/.env.local', '/CLAUDE.md', '/portal/middleware.ts'].map(p => attempt(p, async () => {
  check((await get(SITE + p)).status !== 200, `${SITE}${p} can be opened by anyone`)
})))

// 5. Known faults in the packages the portal runs on.
await attempt('Packages', async () => {
  let out
  try { out = execFileSync('npm', ['audit', '--omit=dev', '--json'], { cwd: 'portal', encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }) } catch (err) { out = err.stdout }
  const audit = JSON.parse(out)
  if (!audit.vulnerabilities) throw new Error('npm could not check')
  for (const v of Object.values(audit.vulnerabilities)) if (['high', 'critical'].includes(v.severity)) bad.push(`Package ${v.name}: ${v.severity} fault`)
  passed++
})

console.log(`${passed} checks passed`)
console.log(`\nWRONG (${bad.length})`); for (const b of bad) console.log(`  ${b}`)
console.log(`\nCOULDN'T CHECK (${unsure.length})`); for (const u of unsure) console.log(`  ${u}`)
process.exitCode = bad.length ? 1 : 0
