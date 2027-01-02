// Build step: the main website.
// Each page body lives in v2-src/pages/<route>.html and starts with a meta
// comment: <!--meta {"title": "...", "description": "...", "active": "work"} -->
// This wraps it in the shared head, header and footer and writes
// /<route>/index.html, so the header and footer are written once.
// Guides come from the same CMS articles as the current blog (content/articles,
// Published only): each gets /guides/<slug>/, and the guides hub and home page
// list them where the page source has a <!--guides:...--> marker.
// Links in the source still start with /v2/. publish() drops that, so the source
// and the live addresses can't drift. Styles and scripts stay in /v2/assets/.
// Also writes sitemap.xml and the old blog addresses in _redirects.
// Plain file work, no network: safe to run on every deploy.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, existsSync, rmSync } from 'node:fs'
import { join, relative, dirname } from 'node:path'
import matter from 'gray-matter'
import { marked } from 'marked'
import { BRAND_LOGOS } from './v2-src/details.mjs'
import { TOPICS as TOPIC_ORDER, BY_FILE, BY_CATEGORY } from './v2-src/guide-topics.mjs'
import { SECTORS as SECTOR_LIST, FORMATS, TEAMS_CONFIRMED } from './v2-src/sectors.mjs'
import { JARGON, HOME as JARGON_HOME } from './v2-src/jargon.mjs'
import { SOURCES, RANGE_NOTES } from './v2-src/sector-data.mjs'
import { SOCIAL, NAMED_BRANDS, COMPANY, PEOPLE } from './v2-src/details.mjs'
// Browse order for the cuisines; anything not listed goes at the end.
const ORDER = ['coffee', 'drinks', 'bakery', 'sandwiches', 'quick-service', 'pizza', 'asian-food', 'desserts', 'healthy-food']
const SECTOR_PAGES = [...SECTOR_LIST].sort((a, b) => (ORDER.indexOf(a.slug) + 1 || 99) - (ORDER.indexOf(b.slug) + 1 || 99))

const ROOT = process.cwd()
const SRC = join(ROOT, 'v2-src', 'pages')
const SITE = (process.env.SITE_URL || 'https://franchisefoundry.co.uk').replace(/\/$/, '')
const PORTAL = 'https://portal.franchisefoundry.co.uk'
const MATCH = PORTAL + '/get-matched' // the live matcher: it scores people and saves the lead
const LOGIN = PORTAL + '/login'
const log = (...a) => console.log('[build-v2]', ...a)

// Pages that must not go live: the review page, and the OakBerry page until its content is real.
// The matching and log in mock-ups are in v2-src/parked/; _redirects sends their addresses to the portal.
const HELD = ['preview', 'brands/oakberry']
// The Explore franchising guides and their menus. To take them down, set this to false and send
// /franchises/* to /guides/ in _redirects.
const EXPLORE = true
// The marketplace at /foundry/ only says "Coming soon", so links to it go to For partners, where
// people can apply. Set this to true when The Foundry opens.
const FOUNDRY_OPEN = false
const live = html => (FOUNDRY_OPEN ? html : html.replaceAll('href="/foundry/"', 'href="/v2/for-partners/"')).replace(/\/v2\/(?!assets\/)/g, '/')
const sitemap = []
function publish(route, html, lastmod, file) {
  if (HELD.includes(route) || (!EXPLORE && route.startsWith('franchises'))) { log('held back:', route); return false }
  const dest = file ? join(ROOT, file) : join(ROOT, route, 'index.html')
  mkdirSync(dirname(dest), { recursive: true })
  writeFileSync(dest, live(html))
  if (!file) sitemap.push({ loc: `${SITE}/${route ? route + '/' : ''}`, lastmod })
  return true
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const json = o => JSON.stringify(o).replace(/</g, '\\u003c')
// What Google shows. The brand name goes on the end only where the whole title still fits, and a long
// description stops at the last full sentence that fits. The words on the page don't change.
const BRAND = ' · Franchise Foundry'
// The picture shown when a link is shared (1200 x 630). Harry picked the high street version.
const SHARE_IMAGE = SITE + '/images/share.png'
const searchTitle = t => t.length + BRAND.length <= 65 ? t + BRAND : t
function searchDescription(d) {
  if (d.length <= 160) return d
  let out = ''
  for (const s of d.match(/[^.!?]+[.!?]+(?=\s|$)\s*/g) || []) { if ((out + s).trim().length > 160) break; out += s }
  return out.trim().length >= 70 ? out.trim() : d
}
const strip = s => s.replace(/<[^>]+>/g, '').replace(/&(#39|#x27|quot|amp|lt|gt|nbsp);/g, (m, e) => ({ '#39': "'", '#x27': "'", quot: '"', amp: '&', lt: '<', gt: '>', nbsp: ' ' })[e]).replace(/\s+/g, ' ').trim()

// Cuisine and "how you'd run it" links go to their guides (v2-src/sectors.mjs). Budget and area
// links open the portal matcher with that answer filled in (see v2-src/README.md).
const GUIDE = '/v2/guides/how-to-buy-a-franchise/'
// An article's guide page, or How to buy if it's been unpublished in the CMS.
const articleHref = file => { const g = GUIDES.find(x => x.file === file); return g ? `/v2/guides/${g.slug}/` : GUIDE }
const list = (arr, href) => arr.map(t => ({ t, href }))
const BUDGETS = ['Under £50k', '£50k to £100k', '£100k to £150k', '£150k to £250k', '£250k+']
const AREAS = ['London', 'Manchester', 'Birmingham', 'Leeds', 'Bristol']
const byBudget = BUDGETS.map((t, i) => ({ t, href: `${MATCH}?budget=${i}` }))
const byArea = AREAS.map(t => ({ t, href: `${MATCH}?area=${t}` }))

const NAV = [
  { k: 'work', t: 'Who we work with', href: '/v2/brands/' },
  { k: 'foundry', t: 'The Foundry', href: '/foundry/' },
  { k: 'brands', t: 'For brands', href: '/v2/for-brands/' },
  { k: 'guides', t: 'Guides', href: '/v2/guides/' },
  { k: 'about', t: 'About', href: '/v2/about/' }
]
const MEGA = [
  { h: 'BY CUISINE', items: SECTOR_PAGES.map(x => ({ t: x.menu || x.short, href: `/v2/franchises/${x.slug}/` })) },
  { h: 'HOW YOU’D RUN IT', items: FORMATS.map(x => ({ t: x.name, href: `/v2/franchises/${x.slug}/` })).concat([{ t: 'See all the guides', href: '/v2/franchises/' }]) },
  { h: 'BY BUDGET', items: byBudget },
  { h: 'BY AREA', items: byArea.slice(0, 4) },
]
const FOOT = [
  { h: 'BY CUISINE', items: SECTOR_PAGES.map(x => ({ t: `${x.short} franchises`, href: `/v2/franchises/${x.slug}/` })) },
  { h: 'HOW YOU’D RUN IT', items: FORMATS.map(x => ({ t: x.name, href: `/v2/franchises/${x.slug}/` })) },
  { h: 'BY BUDGET', items: byBudget },
  { h: 'BY AREA', items: byArea },
  { h: 'GUIDES', items: [{ t: 'How to buy a franchise', href: GUIDE }, { t: 'Fees and royalties', get href() { return articleHref('franchise-royalty-cost.md') } }, { t: 'Funding a franchise', href: GUIDE + '#s6' }, { t: 'Franchise jargon', href: '/v2/guides/franchise-jargon/' }, { t: 'All guides', href: '/v2/guides/' }] },
  { h: 'COMPANY', items: [{ t: 'Who we work with', href: '/v2/brands/' }, { t: 'For brands', href: '/v2/for-brands/' }, { t: 'For partners', href: '/v2/for-partners/' }, { t: 'About and contact', href: '/v2/about/' }, { t: 'Log in', href: LOGIN }] }
]

// The real logo: grey lettering on light backgrounds, white on dark.
const LOGO = (dark = false) => `<img class="ff-logo" src="/images/${dark ? 'copy-of-franchise-foundry-logo-final-2' : 'logo-full'}.png" alt="Franchise Foundry" width="154" height="40">`
const links = items => items.map(i => `<li><a href="${i.href}">${esc(i.t)}</a></li>`).join('')

function header(active) {
  const nav = NAV.map(l => `<a href="${l.href}"${l.k === active ? ' aria-current="page"' : ''}>${l.t}</a>`).join('\n      ').replace(/(<a href="\/v2\/for-brands\/"[^>]*>For brands<\/a>)/, '$1\n      <a class="m-only" href="/v2/for-partners/">For partners</a>')
  const mega = MEGA.map(c => `<div class="mega-col"><h3>${c.h}</h3>${c.items.map(i => `<a href="${i.href}">${esc(i.t)}</a>`).join('')}</div>`).join('')
  return `<header class="site-h" data-header>
  <div class="bar-in">
    <a class="brand" href="/v2/">${LOGO()}</a>
    <nav class="nav" id="site-nav" aria-label="Main">
      <a class="m-only nav-go" href="${MATCH}">Start matching <span aria-hidden="true">→</span></a>
      ${EXPLORE ? `<button type="button" class="mega-btn${active === 'find' ? ' on' : ''}" aria-expanded="false" aria-controls="mega">Explore franchising <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>` : ''}
      ${nav}
      <a class="m-only" href="${LOGIN}">Log in</a>
    </nav>
    <div class="h-actions">
      <a class="login" href="${LOGIN}">Log in</a>
      <a class="btn btn-primary btn-sm" href="${MATCH}">Start matching <span aria-hidden="true">↗</span></a>
      <button type="button" class="menu-btn" aria-expanded="false" aria-controls="site-nav">Menu</button>
    </div>
  </div>
  ${EXPLORE ? `<div class="mega" id="mega" hidden>
    <div class="mega-in">
      <a class="mega-cta" href="${MATCH}"><span class="k">◆ FREE · ABOUT 2 MINUTES</span><span class="t">Get matched: we score every brand against you</span><span class="go">Start matching ↗</span></a>
      ${mega}
    </div>
  </div>` : ''}
</header>`
}

function footer() {
  return `<footer class="site-f">
  <div class="wrap in">
    <div class="cols">
      <div class="stack" style="--gap:12px">
        ${LOGO(true)}
        <span style="color:var(--gold-soft);font-weight:600">Discover. Connect. Franchise.</span>
        <a href="mailto:connect@franchisefoundry.co.uk" style="color:#fff;text-decoration:none">connect@franchisefoundry.co.uk</a>
        <span class="row social">${SOCIAL.map(([t, href]) => `<a href="${href}" target="_blank" rel="noopener">${t} <span aria-hidden="true">↗</span></a>`).join('')}</span>
      </div>
      ${FOOT.filter(c => EXPLORE || ['GUIDES', 'COMPANY'].includes(c.h)).map(c => `<details data-m-fold open><summary><h2>${c.h}</h2></summary><ul>${links(c.items)}</ul></details>`).join('\n      ')}
    </div>
    <div class="legal">
      <span>© ${new Date().getFullYear()} ${[COMPANY.number ? 'Franchise Foundry Ltd' : 'Franchise Foundry', COMPANY.number && `Registered in England and Wales, company number ${COMPANY.number}`, COMPANY.address && `Registered office: ${COMPANY.address}`].filter(Boolean).map(esc).join(' · ')}</span>
      <span class="row" style="gap:20px"><a href="${PORTAL}/privacy">Privacy</a><a href="/terms">Terms</a><a href="${PORTAL}/privacy#cookies">Cookies</a></span>
    </div>
  </div>
</footer>`
}

// Structured data the brief asks for, built from the page itself.
function schema(meta, body, url) {
  const out = []
  if (meta.org) out.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Franchise Foundry', url: SITE + '/' }, { '@context': 'https://schema.org', '@type': 'Organization', name: 'Franchise Foundry', legalName: 'Franchise Foundry Ltd', url: SITE + '/', logo: SITE + '/images/logo-full.png', sameAs: SOCIAL.map(s => s[1]), email: 'connect@franchisefoundry.co.uk', slogan: 'Discover. Connect. Franchise.', founder: [{ '@type': 'Person', name: 'Harry' }, { '@type': 'Person', name: 'Ben' }] })
  const qa = [...body.matchAll(/<button[^>]*data-q[^>]*>([\s\S]*?)<\/button>\s*<p class="a"[^>]*>([\s\S]*?)<\/p>/g)]
  if (qa.length) out.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qa.map(m => ({ '@type': 'Question', name: strip(m[1]), acceptedAnswer: { '@type': 'Answer', text: strip(m[2].replace(/<a class="link"[\s\S]*?<\/a>/g, '')) } })) })
  const crumb = body.match(/<nav aria-label="Breadcrumb"[^>]*>([\s\S]*?)<\/nav>/)
  if (crumb) {
    const items = [...crumb[1].matchAll(/<(?:a href="([^"]*)"|span aria-current="page")[^>]*>([^<]*)</g)]
    out.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((m, i) => ({ '@type': 'ListItem', position: i + 1, name: m[1] ? strip(m[2]) : meta.article?.headline || strip(m[2]), item: SITE + (m[1] || url) })) })
  }
  if (meta.article) {
    const a = meta.article, org = a.author === 'Franchise Foundry'
    out.push({ '@context': 'https://schema.org', '@type': 'Article', headline: a.headline || meta.title.split(' · ')[0], mainEntityOfPage: SITE + url, image: SHARE_IMAGE, author: org ? { '@type': 'Organization', name: a.author, url: SITE + '/' } : { '@type': 'Person', name: a.author, url: SITE + '/v2/about/' }, ...(a.published ? { datePublished: a.published } : {}), dateModified: a.modified, publisher: { '@type': 'Organization', name: 'Franchise Foundry' } })
  }
  return out.map(o => `<script type="application/ld+json">${json(o)}</script>`).join('\n')
}

function page(meta, body, url) {
  meta = { ...meta, description: searchDescription(meta.description) }
  const app = meta.layout === 'app'
  const scripts = ['/v2/assets/v2.js', ...(meta.scripts || [])].map(s => `<script src="${s}" defer></script>`).join('\n')
  return `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}">
${meta.noindex ? '<meta name="robots" content="noindex">\n' : ''}<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.description)}">
<meta property="og:type" content="${meta.article ? 'article' : 'website'}">
<meta property="og:site_name" content="Franchise Foundry">
<meta property="og:locale" content="en_GB">
<meta property="og:url" content="${SITE + url}">
<meta property="og:image" content="${SHARE_IMAGE}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Franchise Foundry. Find the franchise that fits you.">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${SITE + url}">
<link rel="icon" type="image/png" href="/images/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/v2/assets/v2.css">
<link rel="stylesheet" href="/v2/assets/phone.css" media="(max-width: 720px)">
${schema(meta, body, url)}
${scripts}
</head>
<body${(() => { const c = [meta.bodyClass, !app && !meta.noBar ? 'has-m-bar' : ''].filter(Boolean).join(' '); return c ? ` class="${c}"` : '' })()}>
<a class="skip" href="#main">Skip to content</a>
${app ? '' : header(meta.active) + '\n'}${body.trim()}
${app ? '' : footer() + '\n'}${!app && !meta.noBar ? '<div class="m-bar"><small>FREE<br>ABOUT 2 MIN</small><a class="btn btn-primary" href="' + MATCH + '">Start matching <span aria-hidden="true">↗</span></a></div>\n' : ''}</body>
</html>
`
}

function walk(dir) {
  return readdirSync(dir).flatMap(f => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? walk(p) : f.endsWith('.html') ? [p] : []
  })
}

// ── Guides from the CMS ─────────────────────────────────────────────────────
const ARTICLES = join(ROOT, 'content', 'articles')
const ukDate = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
const iso = d => new Date(d).toISOString()
const slugify = t => {
  const full = String(t).toLowerCase().replace(/[’']/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  if (full.length <= 64) return full
  const cut = full.slice(0, 65)
  return cut.slice(0, cut.lastIndexOf('-'))
}
const topicKey = c => slugify(c || 'Guides')
const initials = n => n === 'Franchise Foundry' ? 'FF' : String(n).trim().charAt(0).toUpperCase()

function loadGuides() {
  if (!existsSync(ARTICLES)) return []
  const out = []
  for (const f of readdirSync(ARTICLES).filter(f => f.endsWith('.md'))) {
    const { data, content } = matter(readFileSync(join(ARTICLES, f), 'utf8'))
    const status = data.status || (data.draft ? 'Draft' : 'Published')
    if (String(status).toLowerCase() !== 'published') continue
    const title = data.title || 'Untitled'
    out.push({
      file: f, title, content,
      slug: data.slug ? slugify(data.slug) : slugify(title),
      oldUrl: '/articles/' + (data.slug || f.replace(/\.md$/, '')).toLowerCase().replace(/[^a-z0-9-]/g, '-') + '.html',
      excerpt: data.excerpt || data.description || '',
      category: BY_FILE[f] || BY_CATEGORY[data.category] || TOPIC_ORDER[0],
      author: data.author || 'Franchise Foundry',
      date: data.date || new Date().toISOString(),
      featured: data.featured === true,
      minutes: Math.max(1, Math.round(content.trim().split(/\s+/).length / 200)),
    })
  }
  out.sort((a, b) => new Date(b.date) - new Date(a.date))
  const seen = new Set()
  for (const g of out) { while (seen.has(g.slug) || ['how-to-buy-a-franchise', 'franchise-jargon'].includes(g.slug)) g.slug += '-2'; seen.add(g.slug) }
  return out
}

const byline = (g, dark) => `<span class="by"><span class="avatar" style="--s:26px;font-size:${g.author === 'Franchise Foundry' ? 9 : 11}px${dark ? ';background:var(--gold);color:var(--ink)' : ''}">${esc(initials(g.author))}</span>${esc(g.author)} · ${esc(ukDate(g.date))}</span>`
const guideCard = g => `<a class="card stack guide-card sm" data-topic="${topicKey(g.category)}" href="/v2/guides/${g.slug}/"><span class="kicker green">${esc(g.category.toUpperCase())} · ${g.minutes} MIN</span><span class="gt">${esc(g.title)}</span>${byline(g)}</a>`

function guidePage(g, all) {
  // Body: CMS markdown, h2s get ids for the contents list, and the matching prompt sits halfway down.
  let html = marked.parse(g.content)
  const toc = []
  html = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_, inner) => {
    const id = 's' + (toc.length + 1)
    toc.push({ id, text: strip(inner) })
    return `<h2 id="${id}">${inner}</h2>`
  })
  const cta = `<a class="dark between inline-cta" href="${MATCH}"><span><span class="kicker" style="display:block">◆ FREE · ABOUT 2 MINUTES</span><span style="display:block;margin-top:4px;font-size:19px;font-weight:700">See which franchises fit your budget and area</span></span><span class="btn btn-gold btn-sm" style="min-height:46px">Start matching ↗</span></a>`
  if (toc.length >= 3) {
    const at = html.indexOf(`<h2 id="s${Math.ceil(toc.length / 2) + 1}">`)
    html = html.slice(0, at) + cta + '\n' + html.slice(at)
  } else html += cta
  const next = all.filter(x => x !== g && x.category === g.category).concat(all.filter(x => x !== g && x.category !== g.category)).slice(0, 3)
  const body = `<main id="main" style="font-size:16px;line-height:1.65">
  <header class="rule-b">
    <div class="wrap-narrow" style="padding-top:24px;padding-bottom:48px">
      <nav aria-label="Breadcrumb" class="crumb"><a href="/v2/">Home</a><span aria-hidden="true">/</span><a href="/v2/guides/">Guides</a><span aria-hidden="true">/</span><span aria-current="page">${esc(g.category)}</span></nav>
      <h1 style="margin-top:28px;font-size:clamp(34px,4.6vw,56px);line-height:1.02;letter-spacing:-.045em;font-weight:700;max-width:860px">${esc(g.title)}</h1>
      ${g.excerpt ? `<p class="muted" style="margin-top:18px;font-size:20px;line-height:1.5;max-width:760px">${esc(g.excerpt)}</p>` : ''}
      <div class="row mt-24" style="gap:12px 20px">
        <span class="row" style="gap:10px;flex-wrap:nowrap"><span class="avatar" style="font-size:${g.author === 'Franchise Foundry' ? 11 : 13}px">${esc(initials(g.author))}</span><b style="font-size:15px">${esc(g.author)}</b></span>
        <span class="mono xs label">${esc(ukDate(g.date).toUpperCase())} · ${g.minutes} MIN READ</span>
      </div>
    </div>
  </header>
  <div class="wrap-narrow guide-body">
    ${toc.length >= 3 ? `<nav aria-label="On this page" class="toc"><details data-m-fold open><summary class="kicker" style="margin-bottom:10px;cursor:pointer">ON THIS PAGE</summary><ol>${toc.map((t, i) => `<li><a href="#${t.id}"><span>${String(i + 1).padStart(2, '0')}</span>${esc(t.text)}</a></li>`).join('')}</ol></details></nav>` : ''}
    <article class="prose cms">
${html}
      <div class="card row" style="margin-top:48px;gap:16px;padding:22px;border-radius:18px">
        <span class="avatar" style="--s:56px;font-size:15px">${esc(initials(g.author))}</span>
        <div style="flex:1 1 280px"><b>Written by ${esc(g.author)}</b><div class="muted" style="font-size:14px">Built by hospitality operators. Free advice and matching for franchisees: brands pay us only when someone signs.</div></div>
        <a class="btn btn-tint btn-sm" href="/v2/about/">About us</a>
      </div>
    </article>
  </div>
  ${next.length ? `<section class="surface" style="border-bottom:0"><div class="wrap-narrow" style="padding-top:56px;padding-bottom:72px"><h2 style="font-size:26px;letter-spacing:-.03em;font-weight:700;margin-bottom:18px">Read next</h2><div class="auto" style="--min:300px;--gap:14px">${next.map(x => `<a class="card stack" style="--gap:8px;padding:20px;border-radius:14px" href="/v2/guides/${x.slug}/"><span class="kicker green">${esc(x.category.toUpperCase())}</span><b style="font-size:18px;line-height:1.25">${esc(x.title)}</b></a>`).join('')}</div></div></section>` : ''}
</main>`
  return page({ title: searchTitle(g.title), description: g.excerpt || g.title, active: 'guides', article: { headline: g.title, author: g.author, published: iso(g.date), modified: iso(g.date) } }, body, `/v2/guides/${g.slug}/`)
}

// ── Sector guides ───────────────────────────────────────────────────────────
// Cost ranges come from v2-src/sector-data.mjs: the lowest and highest that UK brands publish. A range
// needs at least two brands, so no page ever shows one brand's numbers. Without that, nothing shows.
const round = n => n >= 95 ? Math.round(n / 5) * 5 : Math.round(n)
const pounds = n => n >= 1000 ? `£${n / 1000}m` : `£${n}k`
function range(list, get, show) {
  const found = list.map(s => ({ s, v: get(s) })).filter(x => x.v)
  if (found.length < 2) return null
  const lo = show.round(Math.min(...found.map(x => x.v[0]))), hi = show.round(Math.max(...found.map(x => x.v[1])))
  const open = show.open && found.some(x => x.s.from && show.round(x.v[1]) === hi) // the dearest says "from"
  if (lo === hi) return (open ? 'From ' : '') + show.text(lo)
  return `${show.text(lo)}–${show.text(hi)}${open ? '+' : ''}`
}
const money = { round, text: pounds, open: true }, fees = { round: Math.round, text: pounds }
const percent = { round: n => n, text: n => `${n}%` }
function costs(x) {
  const way = FORMATS.includes(x)
  const list = SOURCES.filter(s => way ? s.ways?.[x.slug] : s.sectors.includes(x.slug))
  const checked = list.map(s => s.checked).sort()[0]
  return {
    total: range(list, s => way ? s.ways[x.slug] : s.total, money),
    fee: way ? null : range(list, s => s.fee, fees),
    royalty: way ? null : range(list, s => s.royalty, percent),
    marketing: way ? null : range(list, s => s.marketing && [s.marketing, s.marketing], percent),
    format: name => range(list, s => s.formats?.[name], money),
    // {Mobile van} in a note becomes that format's range
    note: (RANGE_NOTES[x.slug]?.text || '').replace(/\{(.+?)\}/g, (_, name) => range(list, s => s.formats?.[name], money)?.replace('–', ' to ').replace(/\+$/, ' and up')),
    checked: checked && new Date(checked).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
  }
}
const factTile = (k, v) => v ? `<div><div class="k">${k}</div><div class="v" style="font-size:15px">${esc(v)}</div></div>` : ''
const costSource = c => c.total ? `<div class="stack" style="--gap:6px"><p class="small muted mw-560">${c.note ? esc(c.note) + ' ' : ''}Ask what’s included, especially VAT and working capital.</p><div class="mono label" style="font-size:11px">From UK brands’ published figures · checked ${c.checked}</div></div>` : ''
const costAnswer = c => `The UK brands we checked publish figures of about ${c.total.replace('–', ' to ').replace(/^(.*)\+$/, '$1 and up')}. ${c.note ? c.note + ' ' : ''}${c.fee ? `The one-off franchise fee is about ${c.fee.replace('–', ' to ')}. Check if it’s included in the total. ` : ''}${c.marketing ? `On top of the royalty, some charge a marketing levy, about ${c.marketing.replace('–', ' to ')} of sales. ` : ''}Brands add it up differently, so ask what’s included, especially VAT, working capital and the fit-out.`
// Every Start matching link on a guide says where the person came from, so the matcher can too.
const fromGuide = (html, slug) => html.replaceAll(`href="${MATCH}"`, `href="${MATCH}?from=${slug}"`)
function sectorPage(x) {
  const lower = x.noun, cap = lower.charAt(0).toUpperCase() + lower.slice(1)
  const others = SECTOR_PAGES.filter(o => o !== x)
  const c = costs(x), byFormat = x.formats.map(f => c.format(f[0])), priced = byFormat.some(Boolean)
  const faq = [[`What do ${lower} franchises cost in the UK?`, costAnswer(c)]].concat(x.faq)
    .concat([[`Will matching only show me ${lower} franchises?`, `No. We score you against every brand we work with, across every sector, and tell you honestly if nothing fits your budget or area.`]])
  const body = `<main id="main">
  <section class="gridbg rule-b">
    <nav aria-label="Breadcrumb" class="wrap crumb" style="padding-top:20px"><a href="/v2/">Home</a><span aria-hidden="true">/</span><a href="/v2/franchises/">Explore franchising</a><span aria-hidden="true">/</span><span aria-current="page">${esc(x.name)}</span></nav>
    <div class="wrap split" style="--min:480px;--gap:40px 56px;padding-top:28px;padding-bottom:64px">
      <div class="stack" style="--gap:20px">
        <div class="eyebrow"><span class="d">◆</span> Explore franchising · ${esc(x.name)}</div>
        <h1 style="font-size:clamp(40px,5.4vw,68px);line-height:.98;letter-spacing:-.05em;font-weight:700">${esc(x.short)} franchises in the UK: what to know first</h1>
        <p class="lede mw-560">${esc(x.lede)} Here’s what they cost, the formats, and how to tell if one suits you.</p>
        <div class="facts" style="--min:118px">
          ${factTile('TOTAL INVESTMENT', c.total)}${factTile('FRANCHISE FEE', c.fee)}${factTile('ROYALTY', c.royalty && c.royalty + ' of sales')}${factTile('TYPICAL TEAM', TEAMS_CONFIRMED && x.team)}
        </div>
        ${costSource(c)}
      </div>

      <div class="dark stack" style="--gap:14px;padding:24px;border-radius:20px">
        <div class="kicker">◆ FREE · ABOUT 2 MINUTES</div>
        <div style="font-size:28px;line-height:1.1;font-weight:700;letter-spacing:-.03em">Good place to start. Let’s find what fits you.</div>
        <p style="font-size:14px;color:var(--on-dark)">We’ll score you against every brand we work with, across every sector, not just ${esc(lower)}. If nothing fits, we’ll tell you straight.</p>
        <a class="btn btn-gold btn-lg" href="${MATCH}">Start matching <span aria-hidden="true">↗</span></a>
        <div class="xs" style="color:var(--on-dark-2);text-align:center">Free. Ben or Harry talks it through with you on a 20-minute call.</div>
      </div>
    </div>
  </section>

  <section class="wrap" style="padding-top:80px;padding-bottom:56px">
    <h2 class="h3" style="margin-bottom:8px">${esc(x.short)} formats, side by side</h2>
    <p class="muted mb-24">Cost and hours change a lot with the format.${priced ? '' : ' Brands here rarely publish a cost for each one, so ask.'}</p>
    <div class="table-box">
      <table class="table cards">
        <thead><tr><th scope="col">FORMAT</th>${priced ? '<th scope="col">INVESTMENT</th>' : ''}${TEAMS_CONFIRMED ? '<th scope="col">TEAM</th>' : ''}<th scope="col">HOURS</th><th scope="col">SUITS</th></tr></thead>
        <tbody>
          ${x.formats.map((f, i) => `<tr><td style="font-weight:700">${esc(f[0])}</td>${priced ? `<td class="${byFormat[i] ? 'mono' : 'muted'}" data-label="INVESTMENT">${byFormat[i] || 'Not enough published'}</td>` : ''}${TEAMS_CONFIRMED ? `<td data-label="TEAM">${esc(f[1])}</td>` : ''}<td data-label="HOURS">${esc(f[2])}</td><td class="muted" data-label="SUITS">${esc(f[3])}</td></tr>`).join('\n          ')}
        </tbody>
      </table>
    </div>
  </section>

  <section class="surface">
    <div class="wrap split" style="padding-top:72px;padding-bottom:72px">
      <div>
        <div class="row" style="gap:12px">
          <span class="avatar">${esc(x.author.charAt(0))}</span>
          <div><div class="kicker green">OUR TAKE</div><div class="muted" style="font-size:14px">${esc(x.author)}, co-founder</div></div>
        </div>
        <h2 class="h3 mt-16">What we look at in any ${esc(lower)} business.</h2>
      </div>
      <ol class="rules sm">
        ${x.take.map((t, i) => `<li><span class="n">0${i + 1}</span><div><div class="t">${esc(t[0])}</div><div class="muted">${esc(t[1])}</div></div></li>`).join('\n        ')}
      </ol>
    </div>
  </section>

  <section class="wrap" style="padding-top:80px">
    <div class="card split" style="--min:380px;--gap:24px 48px;--align:center;padding:32px;border-radius:20px">
      <div>
        <div class="kicker gold">NOT SURE ${esc(lower.toUpperCase())} IS RIGHT?</div>
        <h2 class="h3 mt-10">Have a look at these too.</h2>
      </div>
      <div class="stack" style="--gap:14px">
        <p class="muted">${esc(x.alt)} Matching looks at all of them, so you see what fits your budget, area and life, not just the sector you started with.</p>
        <div class="row"><a class="btn btn-primary" href="${MATCH}">Start matching <span aria-hidden="true">↗</span></a><a class="link" href="/v2/franchises/">Compare sectors ↗</a></div>
      </div>
    </div>
  </section>

  <section class="wrap split" style="--gap:40px 56px;padding-top:80px;padding-bottom:64px">
    <div>
      <h2 class="h3">${esc(x.short)} franchise questions</h2>
      <div class="stack mt-24" style="--gap:10px">
        <a class="card between" style="align-items:center;gap:12px;padding:14px 16px;border-radius:12px" href="${GUIDE}"><span><span class="mono" style="display:block;font-size:10px;color:var(--green)">GUIDE</span><b style="font-weight:600">How to buy a franchise in the UK</b></span><span aria-hidden="true">↗</span></a>
        <a class="card between" style="align-items:center;gap:12px;padding:14px 16px;border-radius:12px" href="/v2/guides/"><span><span class="mono" style="display:block;font-size:10px;color:var(--green)">GUIDES</span><b style="font-weight:600">Everything we’ve written for franchisees</b></span><span aria-hidden="true">↗</span></a>
      </div>
    </div>
    <div class="faq" data-faq>
      ${faq.map((q, i) => `<div><button type="button" data-q aria-expanded="${i === 0}">${esc(q[0])}</button><p class="a">${esc(q[1])}</p></div>`).join('\n      ')}
    </div>
  </section>

  <section class="rule-t">
    <div class="wrap" style="padding-top:40px;padding-bottom:64px">
      <div class="kicker" style="margin-bottom:12px">OTHER CUISINES</div>
      <div class="row scroll-m" style="gap:8px">${others.map(o => `<a class="pill" href="/v2/franchises/${o.slug}/">${esc(o.short)} franchises</a>`).join('')}</div>
      <div class="kicker" style="margin:24px 0 12px">HOW YOU’D RUN IT</div>
      <div class="row scroll-m" style="gap:8px">${FORMATS.map(o => `<a class="pill" href="/v2/franchises/${o.slug}/">${esc(o.name)}</a>`).join('')}</div>
    </div>
  </section>
</main>`
  return fromGuide(page({ title: `${x.short} franchise costs in the UK · Franchise Foundry`, description: `What ${lower} franchises cost in the UK, the formats, the hours, and how to tell if one suits you.`, active: 'find' }, body, `/v2/franchises/${x.slug}/`), x.slug)
}
function formatPage(x) {
  const cap = x.name, lower = x.noun
  const others = FORMATS.filter(o => o !== x)
  const c = costs(x)
  const bySlug = Object.fromEntries(SECTOR_PAGES.map(c => [c.slug, c]))
  const faq = [[`What do ${lower} franchises cost in the UK?`, c.total ? costAnswer(c) : x.cost]].concat(x.faq)
    .concat([[`Will matching only show me ${lower} franchises?`, `No. We score you against every brand we work with, however it runs, and tell you honestly if nothing fits.`]])
  const body = `<main id="main">
  <section class="gridbg rule-b">
    <nav aria-label="Breadcrumb" class="wrap crumb" style="padding-top:20px"><a href="/v2/">Home</a><span aria-hidden="true">/</span><a href="/v2/franchises/">Explore franchising</a><span aria-hidden="true">/</span><span aria-current="page">${esc(cap)}</span></nav>
    <div class="wrap split" style="--min:480px;--gap:40px 56px;padding-top:28px;padding-bottom:64px">
      <div class="stack" style="--gap:20px">
        <div class="eyebrow"><span class="d">◆</span> How you’d run it · ${esc(cap)}</div>
        <h1 style="font-size:clamp(40px,5.4vw,68px);line-height:.98;letter-spacing:-.05em;font-weight:700">${esc(x.short)} franchises: what to know first</h1>
        <p class="lede mw-560">${esc(x.lede)}</p>
        <div class="facts" style="--min:140px">
          ${factTile('INVESTMENT', c.total)}${factTile('TYPICAL TEAM', TEAMS_CONFIRMED && x.team)}${factTile('HOURS', x.hours)}
        </div>
        ${costSource(c)}
      </div>
      <div class="dark stack" style="--gap:14px;padding:24px;border-radius:20px">
        <div class="kicker">◆ FREE · ABOUT 2 MINUTES</div>
        <div style="font-size:28px;line-height:1.1;font-weight:700;letter-spacing:-.03em">${esc(x.short)}’s one way to run it. Let’s find what fits you.</div>
        <p style="font-size:14px;color:var(--on-dark)">We’ll score you against every brand we work with, however it runs. If nothing fits, we’ll tell you straight.</p>
        <a class="btn btn-gold btn-lg" href="${MATCH}">Start matching <span aria-hidden="true">↗</span></a>
        <div class="xs" style="color:var(--on-dark-2);text-align:center">Free. Ben or Harry talks it through with you on a 20-minute call.</div>
      </div>
    </div>
  </section>

  <section class="wrap" style="padding-top:80px;padding-bottom:56px">
    <h2 class="h3" style="margin-bottom:8px">Where it works</h2>
    <p class="muted mb-24">The cuisines where this way of running a franchise is common.</p>
    <div class="auto rail" style="--min:260px;--gap:12px">
      ${x.works.map(w => { const c = bySlug[w[0]]; return c ? `<a class="card stack" style="--gap:6px;padding:18px;border-radius:14px" href="/v2/franchises/${c.slug}/"><b>${esc(c.short)} franchises</b><span class="small muted">${esc(w[1])}</span></a>` : '' }).join('\n      ')}
    </div>
  </section>

  <section class="surface">
    <div class="wrap split" style="padding-top:72px;padding-bottom:72px">
      <div>
        <div class="row" style="gap:12px">
          <span class="avatar">${esc(x.author.charAt(0))}</span>
          <div><div class="kicker green">OUR TAKE</div><div class="muted" style="font-size:14px">${esc(x.author)}, co-founder</div></div>
        </div>
        <h2 class="h3 mt-16">What we look at before recommending one.</h2>
      </div>
      <ol class="rules sm">
        ${x.take.map((t, i) => `<li><span class="n">0${i + 1}</span><div><div class="t">${esc(t[0])}</div><div class="muted">${esc(t[1])}</div></div></li>`).join('\n        ')}
      </ol>
    </div>
  </section>

  <section class="wrap" style="padding-top:80px">
    <div class="card split" style="--min:380px;--gap:24px 48px;--align:center;padding:32px;border-radius:20px">
      <div>
        <div class="kicker gold">NOT SURE IT’S FOR YOU?</div>
        <h2 class="h3 mt-10">There are other ways to run one.</h2>
      </div>
      <div class="stack" style="--gap:14px">
        <p class="muted">${esc(x.alt)} Matching looks at every option, so you see what fits your budget, area and life.</p>
        <div class="row"><a class="btn btn-primary" href="${MATCH}">Start matching <span aria-hidden="true">↗</span></a><a class="link" href="/v2/franchises/">Compare options ↗</a></div>
      </div>
    </div>
  </section>

  <section class="wrap split" style="--gap:40px 56px;padding-top:80px;padding-bottom:64px">
    <div>
      <h2 class="h3">${esc(x.short)} franchise questions</h2>
      <div class="stack mt-24" style="--gap:10px">
        <a class="card between" style="align-items:center;gap:12px;padding:14px 16px;border-radius:12px" href="${GUIDE}"><span><span class="mono" style="display:block;font-size:10px;color:var(--green)">GUIDE</span><b style="font-weight:600">How to buy a franchise in the UK</b></span><span aria-hidden="true">↗</span></a>
        <a class="card between" style="align-items:center;gap:12px;padding:14px 16px;border-radius:12px" href="/v2/guides/"><span><span class="mono" style="display:block;font-size:10px;color:var(--green)">GUIDES</span><b style="font-weight:600">Everything we’ve written for franchisees</b></span><span aria-hidden="true">↗</span></a>
      </div>
    </div>
    <div class="faq" data-faq>
      ${faq.map((q, i) => `<div><button type="button" data-q aria-expanded="${i === 0}">${esc(q[0])}</button><p class="a">${esc(q[1])}</p></div>`).join('\n      ')}
    </div>
  </section>

  <section class="rule-t">
    <div class="wrap" style="padding-top:40px;padding-bottom:64px">
      <div class="kicker" style="margin-bottom:12px">OTHER WAYS TO RUN IT</div>
      <div class="row scroll-m" style="gap:8px">${others.map(o => `<a class="pill" href="/v2/franchises/${o.slug}/">${esc(o.name)}</a>`).join('')}</div>
      <div class="kicker" style="margin:24px 0 12px">BY CUISINE</div>
      <div class="row scroll-m" style="gap:8px">${SECTOR_PAGES.map(o => `<a class="pill" href="/v2/franchises/${o.slug}/">${esc(o.short)} franchises</a>`).join('')}</div>
    </div>
  </section>
</main>`
  return fromGuide(page({ title: `${x.short} ${c.total ? 'franchise costs' : 'franchises'} in the UK · Franchise Foundry`, description: x.lede, active: 'find' }, body, `/v2/franchises/${x.slug}/`), x.slug)
}

const GUIDES = loadGuides() // before any page is written: the footer links to one of them

for (const [list, make] of [[SECTOR_PAGES, sectorPage], [FORMATS, formatPage]]) for (const x of list) {
  publish(`franchises/${x.slug}`, make(x))
}
log(EXPLORE ? `wrote ${SECTOR_PAGES.length} cuisine and ${FORMATS.length} "how you'd run it" guides from v2-src/sectors.mjs` : 'Explore franchising guides are off (EXPLORE)')

const FEATURED = GUIDES.find(g => g.featured) || GUIDES[0]
const TOPICS = TOPIC_ORDER.filter(t => GUIDES.some(g => g.category === t))
const MARKERS = {
  'guides:filters': () => ['<button type="button" class="pill" data-key="all" aria-pressed="true">All</button>'].concat(TOPICS.map(t => `<button type="button" class="pill" data-key="${topicKey(t)}" aria-pressed="false">${esc(t)}</button>`)).join('\n        '),
  // The step-by-step guide always leads. The CMS "featured" article comes first in the list below it.
  'guides:start': () => `<a class="dark feature" href="${GUIDE}">
      <img class="feature-img" src="/v2/assets/high-street.svg" alt="" width="600" height="340">
      <span class="stack" style="--gap:14px;padding:36px;justify-content:center">
        <span class="kicker">START HERE</span>
        <span style="font-size:clamp(28px,3.2vw,38px);line-height:1.08;font-weight:700;letter-spacing:-.04em">How to buy a franchise in the UK</span>
        <span style="color:var(--on-dark);font-size:16px">From working out what you can really afford to signing the agreement. Seven steps, in the order they actually happen.</span>
        <span style="color:var(--gold-soft);font-weight:700">Read the guide <span aria-hidden="true">→</span></span>
      </span>
    </a>`,
  'guides:list': () => [FEATURED, ...GUIDES.filter(g => g !== FEATURED)].filter(Boolean).map(guideCard).join('\n      '),
  // Phone home page: the guide's own numbered headings tick through on the card (v2.js moves it on)
  'guides:steps': () => {
    const steps = [...readFileSync(new URL('./v2-src/pages/guides/how-to-buy-a-franchise.html', import.meta.url), 'utf8').matchAll(/<h2[^>]*>\s*\d+\.\s*(.*?)<\/h2>/g)].map(m => m[1].replace(/<[^>]+>/g, '').trim())
    if (!steps.length) return ''
    return `<span class="bars" aria-hidden="true">${'<i></i>'.repeat(steps.length)}</span><span class="step" aria-hidden="true" data-steps="${steps.join('|').replace(/"/g, '&quot;')}"><small>Step 1</small><strong>${steps[0]}</strong></span>`
  },
  'guides:count': () => `${GUIDES.length} GUIDES`,
  'sectors:cards': () => SECTOR_PAGES.map(x => `<a class="card stack sector-card" href="/v2/franchises/${x.slug}/"><span class="kicker green">${esc(x.name.toUpperCase())}</span><b>${esc(x.short)} franchises</b><span class="muted small">${esc(x.lede)}</span><span class="mono xs label">${esc(costs(x).total)}<span class="m-hide"> · ${x.formats.length} FORMATS</span></span></a>`).join('\n      '),
  'formats:cards': () => FORMATS.map(x => `<a class="card stack sector-card" href="/v2/franchises/${x.slug}/"><span class="kicker gold">HOW YOU’D RUN IT</span><b>${esc(x.name)}</b><span class="muted small">${esc(x.lede)}</span><span class="mono xs label">${costs(x).total ? `${esc(costs(x).total)}<span class="m-hide"> · ${esc(x.hours.toUpperCase())}</span>` : `<span class="m-hide">${esc(x.hours.toUpperCase())}</span>`}</span></a>`).join('\n      '),
  // Read next on "How to buy a franchise": the published articles closest to it, topped up with the newest.
  'guides:next': () => ['the-real-cost-of-buying-a-hospitality-franchise-in-2027.md', 'franchise-royalty-cost.md', 'franchisor-support-evaluation.md'].map(f => GUIDES.find(g => g.file === f)).concat(GUIDES).filter((g, i, a) => g && a.indexOf(g) === i).slice(0, 3).map(g => `<a class="card stack" style="--gap:8px;padding:20px;border-radius:14px" href="/v2/guides/${g.slug}/"><span class="kicker green">${esc(g.category.toUpperCase())}</span><b style="font-size:18px;line-height:1.25">${esc(g.title)}</b></a>`).join('\n        '),
  // Jargon answers (v2-src/jargon.mjs). Home's short ones have class "a short", which keeps them out of
  // Home's FAQ data for Google: the full answers on the jargon page are the ones to index.
  'jargon:home': () => JARGON_HOME.map(([q, a]) => `<div><button type="button" data-q aria-expanded="false">${esc(q)}</button><p class="a short">${esc(a)}</p></div>`).join('\n          '),
  'jargon:count': () => String(JARGON.flatMap(g => g[1]).length),
  'jargon:all': () => JARGON.map(([name, terms]) => `<h2>${esc(name)}</h2>
      <div class="faq">
        ${terms.map(([q, a, file, label]) => { const g = file && GUIDES.find(x => x.file === file); return `<div><button type="button" data-q aria-expanded="false">${esc(q)}</button><p class="a">${esc(a)}${g ? ` <a class="link" href="/v2/guides/${g.slug}/">${esc(label)} ↗</a>` : ''}</p></div>` }).join('\n        ')}
      </div>`).join('\n      '),
  'guides:latest': () => GUIDES.slice(0, 3).map(g => guideCard(g).replace(' sm"', '"')).join('\n      '),
}
// Brand strips and founder details come from v2-src/details.mjs. A blank there leaves nothing on the page.
const brandLogo = (b, alt = b) => { const l = BRAND_LOGOS[b]; return l ? `<img class="b-logo${l.shape ? ' ' + l.shape : ''}" src="${l.src}" alt="${esc(alt)}" width="${l.w}" height="${l.h}">` : esc(b) }
const wordmarks = (style = '', hidden = '') => NAMED_BRANDS.map(b => `<span class="wordmark"${style}${hidden}>${brandLogo(b, hidden ? '' : b)}</span>`).join('')
// Eight copies, so the logos never run out part way across a wide monitor. The scroll moves by half of them.
const marquee = (label, cls = '', style = '', mark = '', phone = '') => NAMED_BRANDS.length ? `<div class="marquee${cls}" aria-label="${label}">
      <span class="lab">${mark}${phone ? `<span class="d-txt">${label.toUpperCase()}</span><span class="m-txt">${phone.toUpperCase()}</span>` : label.toUpperCase()}</span>
      <div class="track">${wordmarks(style)}${wordmarks(style, ' aria-hidden="true"').repeat(7)}</div>
    </div>` : ''
// "Who we work with" cards. The name sits next to the logo, so the logo's alt is empty.
const BRAND_KIND = { 'OakBerry': 'Açaí and smoothie bowls', 'Zambrero': 'Mexican quick service', 'You Me Sushi': 'Sushi and Japanese', 'Sides': 'Fried chicken', 'Chapati Man': 'Indian street food', 'Café2U': 'Mobile coffee', 'PG Fast Foods': 'Quick service burgers' }
Object.assign(MARKERS, {
  'brands:cards': () => NAMED_BRANDS.map(b => `<li class="card pad brand-row">${BRAND_LOGOS[b] ? `<span class="lg">${brandLogo(b, '')}</span>` : ''}<span><b>${esc(b)}</b>${BRAND_KIND[b] ? `<span class="label">${BRAND_KIND[b]}</span>` : ''}</span></li>`).join('\n      '),
  'brands:trusted': () => marquee('Who we work with', '', '', '<span class="gold-text">◆</span>'),
  'brands:recruiting': () => marquee('Recruiting with us', ' surface', ' style="font-size:20px"'),
  'brands:row': () => NAMED_BRANDS.length ? `<section aria-label="Brands we work with" class="rule-t rule-b">
    <div class="wrap row" style="gap:16px 40px;padding-top:28px;padding-bottom:28px">
      <span class="kicker"><span class="gold-text">◆</span> WHO WE WORK WITH</span>
      ${wordmarks()}
      <a class="link" style="margin-left:auto" href="/v2/brands/">See them all ↗</a>
    </div>
  </section>` : '',
})
for (const [k, p] of Object.entries(PEOPLE)) Object.assign(MARKERS, {
  // Until there's a photo, an initial stands in for it.
  [`${k}:photo`]: () => p.photo ? `<img src="${esc(p.photo)}" alt="${esc(p.name)}, co-founder" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top">` : `<span class="initial" aria-hidden="true">${esc(p.name.charAt(0))}</span>`,
  [`${k}:role`]: () => p.role ? ` · ${esc(p.role)}` : '',
  [`${k}:bio`]: () => p.bio ? `<p style="color:var(--ink-2)">${esc(p.bio)}</p>` : '',
  [`${k}:linkedin`]: () => p.linkedin ? `<a class="btn btn-outline btn-sm" href="${esc(p.linkedin)}" target="_blank" rel="noopener">LinkedIn ↗</a>` : '',
})
const waiting = [...Object.entries(COMPANY).filter(e => !e[1]).map(e => 'company ' + e[0]), ...Object.values(PEOPLE).flatMap(p => Object.entries(p).filter(e => !e[1]).map(e => `${p.name} ${e[0]}`)), ...(NAMED_BRANDS.length ? [] : ['named brands'])]
if (waiting.length) log('left off the pages, still blank in v2-src/details.mjs:', waiting.join(', '))
const fill = src => src.replace(/<!--((?:guides|jargon|sectors|formats|brands|ben|harry):[a-z]+)-->/g, (m, k) => MARKERS[k] ? MARKERS[k]() : m)

for (const g of GUIDES) {
  publish(`guides/${g.slug}`, guidePage(g, GUIDES), iso(g.date).slice(0, 10))
}
// Old blog address → new guide address, rewritten between the markers in _redirects on every
// build so a renamed guide keeps its old link. Both forms: Netlify also served them without .html.
const START = '# GUIDES:START', END = '# GUIDES:END'
const rules = readFileSync(join(ROOT, '_redirects'), 'utf8')
if (!rules.includes(START) || !rules.includes(END)) throw new Error('_redirects has lost its GUIDES markers')
const moved = GUIDES.flatMap(g => [g.oldUrl, g.oldUrl.replace(/\.html$/, '')].map(from => `${from}  /guides/${g.slug}/  301`))
writeFileSync(join(ROOT, '_redirects'), rules.slice(0, rules.indexOf(START) + START.length) + '\n' + moved.join('\n') + '\n' + rules.slice(rules.indexOf(END)))
log(`wrote ${GUIDES.length} guides from content/articles`)

let n = 0
for (const file of walk(SRC)) {
  const src = readFileSync(file, 'utf8')
  const m = src.match(/^<!--meta\s+([\s\S]*?)-->\s*/)
  if (!m) { log('skipped (no meta comment):', relative(ROOT, file)); continue }
  const meta = JSON.parse(m[1])
  const route = relative(SRC, file).replace(/\.html$/, '').replace(/(^|\/)index$/, '')
  // meta.file: a page that keeps a fixed file name and stays out of the sitemap (the forms post to /thank-you.html)
  const url = '/v2/' + (meta.file || (route ? route + '/' : ''))
  if (publish(route, page(meta, fill(src.slice(m[0].length)), url), meta.article?.modified, meta.file)) n++
}
log(`wrote ${n} pages`)

// The old preview pages would otherwise still be served at /v2/. Keep only the assets.
for (const f of readdirSync(join(ROOT, 'v2'))) if (f !== 'assets') rmSync(join(ROOT, 'v2', f), { recursive: true, force: true })

sitemap.push({ loc: `${SITE}/terms` })
sitemap.sort((a, b) => a.loc < b.loc ? -1 : 1)
writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map(u => `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`)
log(`sitemap.xml: ${sitemap.length} pages`)
