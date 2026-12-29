// Lists what a change touches and the lines worth opening. Reads git only: nothing live, nothing edited.
// It points, it doesn't judge. Never prints a key or a person's details, only where they are.
// Run from the repo root: node .claude/agents/change-check.mjs [base] [head]
import { execFileSync } from 'node:child_process'

const [base = 'origin/main', head = 'HEAD'] = process.argv.slice(2)
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1e9 })
let from
try { from = git('merge-base', base, head).trim() } catch {
  console.error(`Can't compare ${base} with ${head}. Fetch both first.`)
  process.exit(1)
}
const has = (where, text) => { try { git('grep', '-qiF', '-e', text, where); return true } catch { return false } }
const file = path => { try { return git('show', `${head}:${path}`) } catch { return '' } }

// Every added and removed line, with its file and line number.
const added = [], removed = []
let path = '', oldPath = '', n = 0, old = 0, inHunk = false
for (const line of git('-c', 'core.quotePath=false', 'diff', '--no-ext-diff', '--no-color', '--src-prefix=a/', '--dst-prefix=b/', '-U0', from, head).split('\n')) {
  const hunk = line.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)/)
  if (line.startsWith('diff --git ')) inHunk = false
  else if (hunk) { old = +hunk[1]; n = +hunk[2]; inHunk = true }
  else if (!inHunk && line.startsWith('--- ')) oldPath = line.slice(6).trimEnd()
  else if (!inHunk && line.startsWith('+++ ')) path = line.slice(6).trimEnd()
  else if (inHunk && line[0] === '+') added.push({ at: `${path}:${n++}`, path, text: line.slice(1) })
  else if (inHunk && line[0] === '-') removed.push({ at: `${oldPath}:${old++} (before)`, path: oldPath, text: line.slice(1) })
}
const files = git('-c', 'core.quotePath=false', 'diff', '--name-status', from, head).trim().split('\n').filter(Boolean)
const paths = files.filter(f => !f.startsWith('D')).map(f => f.split('\t').at(-1))
const isCode = p => /\.(tsx?|m?js|mts|html)$/.test(p) && !p.startsWith('.claude/')

const look = (title, hits) => {
  const unique = [...new Set(hits)]
  if (unique.length) console.log(`\nLOOK  ${title}\n${unique.map(h => `  ${h}`).join('\n')}`)
}
const lines = (pattern, from = added, where = isCode) => from.filter(l => where(l.path) && pattern.test(l.text)).map(l => l.at)

console.log(`${base} to ${head}: ${files.length} files, ${added.length} lines added, ${removed.length} removed\n${files.join('\n')}`)

// Keys and real people. Checked in every file, because the repo is public.
const any = p => !/package-lock\.json$/.test(p)
look('Could be a key or password', lines(
  /eyJ[\w-]{10,}\.eyJ|sb_secret_\w|\bsk[-_](live|test|ant|proj)[-_]\w|\bre_\w{16,}|\bgh[pousr]_\w{20,}|github_pat_\w|\bAKIA[A-Z0-9]{16}|-----BEGIN [A-Z ]*PRIVATE KEY|(secret|password|passwd|api_?key|token)["']?\s*[:=]\s*["'][^"'\s]{12,}["']/i, added, any))
look('Email address or UK mobile number: is it a real person?', added.filter(l => any(l.path) &&
  ((l.text.match(/[\w.+-]+@[\w-]+\.[\w.-]*[a-z]/gi) ?? []).some(e => !/@(franchisefoundry\.co\.uk|example\.\w+|(\w+\.)?test)$/i.test(e))
    || /(?<!\d)(\+44\s?7|07)\d{3}[\s-]?\d{3}[\s-]?\d{3}(?!\d)/.test(l.text))).map(l => l.at))
look('Files that could hold real records or keys', paths.filter(p => /\.(csv|xlsx?|sql\.gz|dump|env[\w.]*|pem|key|docx|pdf)$|(^|\/)\.env/i.test(p)))

// Ways in.
const signedIn = /auth\.getUser|getClientThread|getOwnAgreement|requireAdmin|verifyAdmin|foundryAccess|CRON_SECRET|alarmSecret/
look('API route changed: check who can call it, and whose record it opens', paths.filter(p => /\/api\/.*route\.ts$/.test(p))
  .map(p => p + (signedIn.test(file(p)) ? '' : '   <- no sign-in check found in this file')))
look('Who gets in, or what they load', paths.filter(p => /middleware\.ts$|lib\/(security|supabase)\/|next\.config|netlify\.toml$|_redirects$|^admin\//.test(p)))
look('A check was taken out', lines(/getUser|role\s*[!=]==|\.eq\(['"]user_id|auth\.uid|Forbidden|Unauthori[sz]ed|rateLimited|recordView|recordDenied|requireAdmin|verifyAdmin|row level security|create policy/i,
  removed, p => isCode(p) || p.endsWith('.sql')))
look('Skips the database rules', lines(/createAdminClient\(|SERVICE_ROLE/))
look('Loads every column', lines(/\.select\(\s*(\)|['"`]\s*\*|['"`][^'"`]*\(\s*\*)/))
look('Raw HTML, a redirect, or running text as code', lines(/dangerouslySetInnerHTML|innerHTML\s*=|insertAdjacentHTML|document\.write|\beval\(|new Function\(|execSync|redirect\((?!\s*['"])/))
look('Written to the logs', lines(/console\.(log|info|warn|error)\(/))

// Where people's details go.
const hosts = [...new Set(added.filter(l => isCode(l.path) || /\.(toml|sql)$/.test(l.path)).flatMap(l => [...l.text.matchAll(/https?:\/\/([\w-]+(?:\.[\w-]+)+)/g)].map(m => m[1].toLowerCase())))]
look('Outside address not seen in the project before', hosts.filter(h => !has(from, h)))
const settings = [...new Set(added.filter(l => isCode(l.path)).flatMap(l => [...l.text.matchAll(/process\.env\.(\w+)/g)].map(m => m[1])))]
look('New setting (a new service or key?)', settings.filter(s => !has(from, s)))
look('Cookies, storage or tracking', lines(/cookies?\.set\(|document\.cookie|localStorage|sessionStorage|gtag\(|googletagmanager|fbq\(|posthog|hotjar|clarity\(/i))
look('Form fields or emails', lines(/<(input|textarea|select)\b|data-netlify|send[A-Z]\w*\(|resend/))
look('Packages changed: check they are needed and run npm audit', paths.filter(p => /(^|\/)package(-lock)?\.json$/.test(p)))

// Database.
const sql = paths.filter(p => p.endsWith('.sql'))
look('Database file', sql)
const name = String.raw`(?:if not exists\s+)?(?:"?public"?\.)?"?(\w+)"?`
look('New table with no row level security in the same file', sql.flatMap(p => {
  const text = file(p).replace(/--.*$/gm, '')
  const added_ = added.filter(l => l.path === p).map(l => l.text).join('\n')
  return [...added_.matchAll(new RegExp(String.raw`create\s+table\s+${name}`, 'gi'))].map(m => m[1])
    .filter(t => !new RegExp(String.raw`alter\s+table\s+(?:if exists\s+)?(?:only\s+)?(?:"?public"?\.)?"?${t}"?\s+enable\s+row\s+level\s+security`, 'i').test(text))
    .map(t => `${p}: ${t}`)
}))
look('Opens the database up', lines(/security definer|grant .* to .*(anon|authenticated|public)|using\s*\(\s*true|with check\s*\(\s*true|disable row level|to\s+anon/i, added, p => p.endsWith('.sql')))
look('Column that could hold personal details: is it cleared when someone is deleted?', lines(
  /^\s*(add column\s+(if not exists\s+)?)?"?\w*(name|email|phone|address|postcode|dob|birth|notes?|capital|income|ip|country|location)"?\s+(text|inet|date|numeric|integer|jsonb|varchar)/i, added, p => p.endsWith('.sql')))

console.log('\nNo flag doesn\'t mean no problem. Read the whole diff.')
