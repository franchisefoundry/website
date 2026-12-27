// The checks behind the seo-check agent. Reads the site, changes nothing, submits nothing.
//   node .claude/agents/seo-check.mjs                 the live site
//   node .claude/agents/seo-check.mjs --local         this folder, after `npm run build`
//   add --json for the raw findings, --table for every page's title and description
// If some addresses can't be reached from a cloud session, put NODE_USE_ENV_PROXY=1 in front.
// It lives in .claude because Netlify publishes the rest of the repo. No packages needed.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { join, normalize, extname } from 'node:path'

const args = process.argv.slice(2)
const LOCAL = args.includes('--local')
const LIVE = 'https://franchisefoundry.co.uk'
const PORTAL = 'https://portal.franchisefoundry.co.uk'
const ROOT = process.cwd()
let BASE = LIVE

const findings = []
const add = (level, check, where, note) => findings.push({ level, check, where, note })
const rules = existsSync('_redirects') ? readFileSync('_redirects', 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')).map(l => { const [from, to, code] = l.split(/\s+/); return { from, to, code: code || '301' } }) : []

// A small stand-in for Netlify, so a branch can be checked before it's merged.
function serve() {
  const types = { '.html': 'text/html', '.xml': 'text/xml', '.txt': 'text/plain', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' }
  const isFile = p => existsSync(p) && statSync(p).isFile()
  const match = path => {
    for (const r of rules) {
      if (r.from.endsWith('/*')) { const pre = r.from.slice(0, -1); if (path.startsWith(pre) || path === pre.slice(0, -1)) return { ...r, to: r.to.replace(':splat', path.slice(pre.length)) } }
      else if (r.from.replace(/\/$/, '') === path.replace(/\/$/, '')) return r
    }
  }
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    const file = join(ROOT, normalize(path))
    const hit = [file, join(file, 'index.html'), file + '.html'].find(isFile)
    const rule = match(path)
    if (rule && !rule.to.includes(':') || rule && /^https?:/.test(rule.to)) if ((!hit || rule.code.endsWith('!')) && /^30/.test(rule.code)) { res.writeHead(parseInt(rule.code), { location: rule.to }); return res.end() }
    if (!hit) { res.writeHead(404, { 'content-type': 'text/html' }); return res.end('Not found') }
    if (hit.endsWith('index.html') && !path.endsWith('/') && !path.endsWith('.html')) { res.writeHead(301, { location: path + '/' }); return res.end() }
    res.writeHead(200, { 'content-type': types[extname(hit)] || 'application/octet-stream', 'content-length': statSync(hit).size })
    res.end(req.method === 'HEAD' ? undefined : readFileSync(hit))
  })
  return new Promise(ok => server.listen(0, '127.0.0.1', () => ok(server)))
}

const cache = new Map()
function get(url, method = 'GET') {
  const key = method + url
  if (!cache.has(key)) cache.set(key, (async () => {
    for (let go = 0; go < 3; go++) try {
      const r = await fetch(url, { method, redirect: 'manual', signal: AbortSignal.timeout(20000) })
      const loc = r.headers.get('location')
      return { url, status: r.status, to: loc && new URL(loc, url).href, type: r.headers.get('content-type') || '', robots: r.headers.get('x-robots-tag') || '', size: +(r.headers.get('content-length') || 0), body: method === 'GET' ? await r.text() : '' }
    } catch (e) { if (go === 2) return { url, status: 0, error: String(e.cause?.code || e.message), body: '', type: '', robots: '' } }
  })())
  return cache.get(key)
}
async function follow(url) {
  const hops = []
  let r = await get(url)
  while (r.to && hops.length < 6) { hops.push(r.status); r = await get(r.to.split('#')[0]) }
  return { ...r, hops }
}
async function each(list, fn, width = 8) {
  const todo = [...list], out = []
  await Promise.all(Array.from({ length: width }, async () => { while (todo.length) out.push(await fn(todo.shift())) }))
  return out
}

const decode = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
const text = s => decode(s.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
const attrs = tag => Object.fromEntries([...tag.matchAll(/([a-z:-]+)(?:="([^"]*)"|='([^']*)')?/gi)].slice(1).map(m => [m[1].toLowerCase(), decode(m[2] ?? m[3] ?? '')]))
const path = u => u.replace(LIVE, '').replace(BASE, '') || '/'
const here = u => u.replace(LIVE, BASE) // canonical and sitemap addresses always name the live site

function parse(html) {
  const tags = n => [...html.matchAll(new RegExp(`<${n}\\b[^>]*>`, 'gi'))].map(m => attrs(m[0]))
  const metas = tags('meta')
  const meta = k => metas.find(m => m.name === k || m.property === k)?.content
  return {
    title: decode(html.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '').trim(),
    description: meta('description') || '', robots: meta('robots') || '', viewport: meta('viewport'), lang: html.match(/<html[^>]*lang="([^"]+)"/)?.[1],
    og: { title: meta('og:title'), url: meta('og:url'), image: meta('og:image'), type: meta('og:type') }, card: meta('twitter:card'),
    canonical: tags('link').find(l => l.rel === 'canonical')?.href,
    headings: [...html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g)].map(m => ({ n: +m[1], t: text(m[2]) })),
    links: [...html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)].map(m => ({ href: attrs(m[0].match(/^<a\b[^>]*>/)[0]).href, t: text(m[1]) })).filter(l => l.href),
    images: tags('img'), ids: new Set([...html.matchAll(/\sid=(?:"([^"]+)"|'([^']+)')/g)].map(m => m[1] || m[2])),
    data: [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => { try { return JSON.parse(m[1]) } catch { return { broken: true } } }),
    main: text(html.match(/<main\b[\s\S]*<\/main>/)?.[0] || html),
  }
}

async function run() {
  // 1. What search engines are told
  const robots = await get(BASE + '/robots.txt')
  if (robots.status !== 200) add('fix', 'robots.txt', '/robots.txt', `returns ${robots.status}`)
  const blocked = [...robots.body.matchAll(/^Disallow:\s*(\S+)/gim)].map(m => m[1])
  const isBlocked = p => blocked.some(b => p.startsWith(b))
  if (blocked.includes('/')) add('fix', 'robots.txt', '/robots.txt', 'blocks the whole site')
  if (!/^Sitemap:/im.test(robots.body)) add('fix', 'robots.txt', '/robots.txt', 'has no Sitemap line')
  const sm = await get(BASE + '/sitemap.xml')
  const listed = [...sm.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => decode(m[1]))
  if (!listed.length) add('fix', 'sitemap', '/sitemap.xml', 'is missing or empty')

  // 2. Every page in the sitemap, then every page linked from those
  const pages = new Map()
  async function visit(url) {
    if (pages.has(url)) return
    pages.set(url, null)
    const r = await get(here(url))
    pages.set(url, { ...r, ...(r.type.includes('html') ? parse(r.body) : {}) })
  }
  await each(listed, visit)
  const inbound = new Map()
  const outward = new Map()
  const linksFrom = (from, p) => {
    for (const l of p.links || []) {
      if (/^(mailto|tel|javascript):/.test(l.href)) continue
      let u; try { u = new URL(l.href, from) } catch { add('fix', 'link', path(from), `bad address "${l.href}"`); continue }
      const clean = (u.origin === new URL(BASE).origin ? LIVE : u.origin) + u.pathname
      if (u.origin === LIVE || u.origin === new URL(BASE).origin) {
        if (clean !== from) { if (!inbound.has(clean)) inbound.set(clean, new Set()); inbound.get(clean).add(from) }
        if (u.hash.length > 1) (outward.get('#') || outward.set('#', []).get('#')).push({ from, to: clean, id: decodeURIComponent(u.hash.slice(1)) })
      } else if (u.origin === PORTAL) (outward.get(clean) || outward.set(clean, new Set()).get(clean)).add(from)
    }
  }
  for (const u of listed) linksFrom(u, pages.get(u))
  const extra = [...inbound.keys()].filter(u => !pages.has(u))
  await each(extra, visit)
  for (const u of extra) linksFrom(u, pages.get(u))

  const titles = {}, descs = {}
  for (const [url, p] of pages) {
    const at = path(url), inMap = listed.includes(url), from = [...(inbound.get(url) || [])].map(path)
    if (p.status !== 200) { add('fix', inMap ? 'sitemap' : 'link', at, `${p.to ? `redirects (${p.status}) to ${path(p.to)}` : `returns ${p.status || p.error}`}${from.length ? `, linked from ${from.slice(0, 3).join(', ')}${from.length > 3 ? ` and ${from.length - 3} more` : ''}` : ''}`); continue }
    if (!p.type.includes('html')) continue
    const hidden = /noindex/i.test(p.robots)
    // A second address for a listed page is fine when its canonical says so (Netlify serves /terms and /terms.html)
    if (!inMap && p.canonical !== url && listed.includes(p.canonical)) continue
    if (inMap && hidden) add('fix', 'sitemap', at, 'is in the sitemap but marked noindex')
    if (inMap && isBlocked(at)) add('fix', 'sitemap', at, 'is in the sitemap but blocked in robots.txt')
    if (!inMap && !hidden && !isBlocked(at)) add('look', 'sitemap', at, 'can be indexed but is not in the sitemap')
    if (hidden) continue
    if (inMap && !from.length) add('look', 'orphan', at, 'no other page links to it')
    if (!p.canonical) add('fix', 'canonical', at, 'has no canonical link')
    else if (p.canonical !== url) add('fix', 'canonical', at, `points to ${p.canonical}`)
    if (p.title) (titles[p.title] ||= []).push(at); else add('fix', 'title', at, 'has no title')
    if (p.description) (descs[p.description] ||= []).push(at); else add('fix', 'description', at, 'has no description')
    if (p.title.length > 65) add('look', 'title', at, `${p.title.length} characters, Google will probably cut it: "${p.title}"`)
    if (p.description.length > 160 || p.description.length < 70) add('look', 'description', at, `${p.description.length} characters (aim for 70 to 160)`)
    if (!p.lang) add('fix', 'language', at, 'has no lang on <html>')
    if (!p.viewport) add('fix', 'phone', at, 'has no viewport tag')
    const h1 = p.headings.filter(h => h.n === 1)
    if (h1.length !== 1) add('fix', 'headings', at, `has ${h1.length} h1s`)
    p.headings.forEach((h, i) => { if (i && h.n > p.headings[i - 1].n + 1) add('look', 'headings', at, `jumps from h${p.headings[i - 1].n} to h${h.n} at "${h.t.slice(0, 50)}"`) })
    for (const k of ['title', 'url', 'image']) if (!p.og[k]) add('look', 'sharing', at, `has no og:${k}`)
    if (p.og.url && p.og.url !== p.canonical) add('fix', 'sharing', at, `og:url is ${p.og.url}`)
    const holes = p.main.match(/\[[^\]]{2,60}\]/g)
    if (holes) add('fix', 'placeholder', at, holes.slice(0, 3).join(' '))
    // Structured data
    const flat = o => o && typeof o === 'object' ? [o, ...Object.values(o).flatMap(flat)] : []
    for (const d of p.data) {
      if (d.broken) { add('fix', 'structured data', at, 'has a block that is not valid JSON'); continue }
      for (const o of flat(d)) for (const k of ['url', 'item', 'image', 'logo']) for (const v of [o[k]].flat()) if (typeof v === 'string' && v.startsWith(LIVE)) {
        const r = await get(here(v.split('#')[0]), 'HEAD')
        if (r.status !== 200) add('fix', 'structured data', at, `${o['@type'] || 'item'} ${k} ${path(v)} ${r.to ? `redirects to ${path(r.to)}` : `returns ${r.status}`}`)
      }
      if (/Article|BlogPosting/.test(d['@type'])) for (const k of ['headline', 'image', 'datePublished', 'dateModified', 'author']) if (!d[k]) add('look', 'structured data', at, `Article has no ${k}`)
    }
    for (const i of p.images) {
      if (!('alt' in i)) add('fix', 'image alt', at, `${i.src} has no alt`)
      if (!i.width && !/position:absolute/.test(i.style || '')) add('look', 'image size', at, `${i.src} has no width and height, so the page can jump as it loads`)
    }
  }
  for (const [what, seen] of [['title', titles], ['description', descs]]) for (const [t, list] of Object.entries(seen)) if (list.length > 1) add('fix', what, list.join(', '), `share the same ${what}: "${t}"`)

  // 3. Links inside pages, and links across to the portal
  for (const { from, to, id } of outward.get('#') || []) { const p = pages.get(to); if (p?.ids && !p.ids.has(id)) add('fix', 'link', path(from), `jumps to ${path(to)}#${id}, which isn't there`) }
  outward.delete('#')
  await each(outward, async ([u, from]) => { const r = await get(u); if (r.status !== 200) add('fix', 'link', u, `returns ${r.status}${r.to ? ` to ${r.to}` : ''}, linked from ${from.size} pages`) })

  // 4. Image weight, including the picture used when a page is shared
  const pics = new Map()
  for (const [u, p] of pages) for (const s of [...(p.images || []).map(i => i.src), p.og?.image]) if (s) { const full = new URL(s, u).href; if (full.startsWith(LIVE)) pics.set(full, u) }
  await each(pics, async ([u, from]) => { const r = await get(here(u), 'HEAD'); if (r.status !== 200) add('fix', 'image', path(from), `${path(u)} returns ${r.status}`); else if (r.size > 150000) add('look', 'image weight', path(u), `${Math.round(r.size / 1024)}KB`) })

  // 5. Old addresses: one permanent hop to a page that works
  const olds = rules.filter(r => /^30/.test(r.code) && !r.from.includes(':'))
  await each(olds, async r => {
    const from = r.from.replace('/*', '/seo-check-test')
    const f = await follow(BASE + from)
    if (r.code.endsWith('!')) { if (!f.hops.length && f.status === 200) add('fix', 'working files', r.from, 'can be opened by anyone'); return }
    if (!f.hops.length && f.status === 200) return add('fix', 'redirect', r.from, 'is still a page, the rule is ignored')
    if (r.from !== '/v2/*' && f.status !== 200) add('fix', 'redirect', r.from, `ends at ${path(f.url)}, which returns ${f.status}`)
    if (f.hops.length > 1) add('look', 'redirect', r.from, `takes ${f.hops.length} hops`)
    if (f.hops[0] === 302) add('info', 'redirect', r.from, `is temporary (302), so Google keeps the old address. Right only if the page is coming back`)
  })

  // 6. Things that should not be found
  const gone = await follow(BASE + '/seo-check-page-that-does-not-exist')
  if (gone.status !== 404) add('fix', '404', '/anything-missing', `returns ${gone.status}, so Google sees made-up addresses as real pages`)
  for (const u of ['/v2/', '/v2/about/', '/v2/guides/']) { const f = await follow(BASE + u); if (!f.hops.length && f.status === 200) add('fix', 'preview pages', u, 'the old preview is still up') }
  const draft = existsSync('content/articles') && readdirSync('content/articles').find(f => f.endsWith('.md'))
  if (draft) { const r = await follow(`${BASE}/content/articles/${draft}`); if (!r.hops.length && r.status === 200) add('fix', 'working files', '/content/articles/', 'the CMS files can be opened by anyone, unpublished drafts included') }
  await each(['/admin/', '/foundry/', '/thank-you.html'], async u => {
    const r = await get(BASE + u); if (r.status !== 200) return
    const hid = /noindex/i.test(parse(r.body).robots + r.robots)
    if (!hid) add('look', 'hidden pages', u, isBlocked(u) ? 'is blocked in robots.txt but has no noindex, so the bare address can still show in Google' : 'can be indexed')
    else if (isBlocked(u)) add('info', 'hidden pages', u, 'has noindex, but robots.txt stops Google reading it')
  })

  // 7. Live only: other versions of the address, and the portal
  if (!LOCAL) {
    for (const u of ['http://franchisefoundry.co.uk/', 'https://www.franchisefoundry.co.uk/', 'https://ffwebsite.netlify.app/']) {
      const f = await follow(u)
      if (f.status === 0 || f.status === 403) add('unknown', 'address', u, `couldn't be reached from here (${f.error || f.status})`)
      else if (parse(f.body).canonical?.startsWith(LIVE) && !f.url.startsWith(LIVE)) add('info', 'address', u, 'serves a copy of the site, but tells Google the main address is the real one')
      else if (!f.url.startsWith(LIVE)) add('look', 'address', u, 'serves a second copy of the site instead of redirecting')
      else if (f.hops.some(h => ![301, 308].includes(h))) add('look', 'address', u, `redirects with ${f.hops.join(', ')}`)
    }
    for (const u of ['/get-matched', '/login', '/privacy']) {
      const r = await get(PORTAL + u); const p = parse(r.body)
      add('info', 'portal', u, `${r.status}, title "${p.title}", description ${p.description.length} characters, robots "${p.robots || r.robots || 'none'}", canonical ${p.canonical || 'none'}`)
    }
    const pr = await get(PORTAL + '/robots.txt'); if (pr.status !== 200) add('look', 'portal', '/robots.txt', `returns ${pr.status}${pr.to ? ' to ' + pr.to : ''} instead of a robots file`)
  }
  return pages
}

const server = LOCAL ? await serve() : null
if (server) BASE = `http://127.0.0.1:${server.address().port}`
const pages = await run()
server?.close()
server?.closeAllConnections()

if (args.includes('--json')) console.log(JSON.stringify(findings, null, 2))
else {
  console.log(`SEO check of ${LOCAL ? 'this folder' : LIVE}: ${pages.size} pages, ${rules.length} redirect rules\n`)
  for (const [k, t] of [['fix', 'FIX'], ['look', 'WORTH A LOOK'], ['unknown', "COULDN'T CHECK"], ['info', 'FOR INFORMATION']]) {
    const f = findings.filter(x => x.level === k)
    console.log(`${t} (${f.length})`)
    const same = {}
    for (const x of f.sort((a, b) => (a.check + a.where).localeCompare(b.check + b.where))) (same[x.check + x.note] ||= []).push(x)
    for (const g of Object.values(same)) if (g.length > 4) console.log(`  [${g[0].check}] ${g.length} pages: ${g[0].note} (first: ${g[0].where})`); else for (const x of g) console.log(`  [${x.check}] ${x.where}: ${x.note}`)
    console.log()
  }
}
if (args.includes('--table')) for (const [u, p] of [...pages].sort()) if (p.title) console.log(`${path(u)}\n  T(${p.title.length}) ${p.title}\n  D(${p.description.length}) ${p.description}\n  H1 ${p.headings.find(h => h.n === 1)?.t}\n  ${p.main.split(' ').length} words, data: ${p.data.map(d => d['@type']).join(', ') || 'none'}`)
process.exitCode = findings.some(f => f.level === 'fix') ? 1 : 0
