// Post-build static page generator.
//
// Vite outputs one dist/index.html with an empty <div id="root">. This script
// renders every marketing route in every language to its own static file:
//
//   dist/<route>/index.html         English
//   dist/<lang>/<route>/index.html  zh, ja, ko, es, fr
//
// Each file carries the page's real content plus its own title, description,
// canonical, Open Graph and hreflang tags, so crawlers and link previews see
// the finished page without running any script. The React app then mounts
// over it as usual. Vercel serves static files before the SPA rewrite.
//
// The page bodies come from the server build of src/entry-server.jsx
// (`vite build --ssr`, written to .ssr/), which runs just before this.
// Also writes dist/app-shell.html (the empty fallback for routes that are not
// prerendered) and dist/sitemap.xml.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { ROUTES } from '../src/data/routes.js'
import { AREAS } from '../src/data/site.js'
import siteConfig from '../src/config/siteConfig.js'
import { LANG_CODES, localizedPath } from '../src/lib/lang.js'

const SITE_URL = siteConfig.siteUrl
const SITE_NAME = siteConfig.siteName
const OG_LOCALE = { en: 'en_NZ', zh: 'zh_CN', ja: 'ja_JP', ko: 'ko_KR', es: 'es_ES', fr: 'fr_FR' }

const here = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.resolve(here, '../dist')
const template = readFileSync(path.join(distDir, 'index.html'), 'utf8')
const { render } = await import(pathToFileURL(path.resolve(here, '../.ssr/entry-server.js')).href)

const escAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
const escText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const absolute = (p) => `${SITE_URL}${p === '/' ? '' : p}`
const langsOf = (route) => (route.translated === false ? ['en'] : LANG_CODES)

function setHead(html, { lng, url, title, desc, alternates }) {
  html = html.replace(/<html lang="[^"]*"/, `<html lang="${lng}"`)
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escText(title)}</title>`)
  html = html.replace(/(<meta name="description" content=")[^"]*(")/, `$1${escAttr(desc)}$2`)
  html = html.replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
  html = html.replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`)
  html = html.replace(/(<meta property="og:locale" content=")[^"]*(")/, `$1${OG_LOCALE[lng]}$2`)
  html = html.replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${escAttr(title)}$2`)
  html = html.replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${escAttr(desc)}$2`)
  html = html.replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${escAttr(title)}$2`)
  html = html.replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${escAttr(desc)}$2`)
  return alternates ? html.replace('</head>', `${alternates}\n  </head>`) : html
}

function alternateLinks(route) {
  if (route.translated === false) return ''
  const href = (lng) => absolute(localizedPath(lng, route.path))
  return [
    `    <link rel="alternate" hreflang="x-default" href="${href('en')}" />`,
    ...LANG_CODES.map((lng) => `    <link rel="alternate" hreflang="${lng}" href="${href(lng)}" />`),
  ].join('\n')
}

// Area pages share one templated title and description; the variables are the
// same ones AreaLanding.jsx passes, in the language being rendered.
function areaVars(route, t) {
  if (!route.area) return undefined
  const a = AREAS[route.area]
  return {
    name: t(`areas.${route.area}.name`),
    time: t('common.minutes', { range: a.driveTime }),
    suburbs: a.suburbs.slice(0, 4).join(', '),
  }
}

let pages = 0
for (const route of ROUTES) {
  for (const lng of langsOf(route)) {
    const { html: body, t } = await render(route.path, lng)
    const vars = areaVars(route, t)
    const title = route.titleKey ? `${t(route.titleKey, vars)} | ${SITE_NAME}`
      : route.title ? `${route.title} | ${SITE_NAME}` : t('meta.siteTitle')
    const desc = route.descKey ? t(route.descKey, vars) : route.desc
    const urlPath = localizedPath(lng, route.path)

    let html = setHead(template, { lng, url: absolute(urlPath), title, desc, alternates: alternateLinks(route) })
    // Pages marked `body: false` load on demand and are mirrored from the
    // platform, so their snapshot keeps the empty root.
    if (route.body !== false) {
      if (!body.includes('<h1')) throw new Error(`prerender: no <h1> rendered for ${urlPath}`)
      html = html.replace('<div id="root"></div>', `<div id="root">${body}</div>`)
    }

    const outDir = path.join(distDir, ...urlPath.split('/').filter(Boolean))
    mkdirSync(outDir, { recursive: true })
    writeFileSync(path.join(outDir, 'index.html'), html)
    pages += 1
  }
}

// Fallback for every URL without a snapshot (unknown paths, untranslated pages
// under a language prefix). It must not claim to be the home page, so it has
// no canonical; the app sets the right tags on load.
const shell = template.replace(/\s*<link rel="canonical" href="[^"]*" \/>/, '')
writeFileSync(path.join(distDir, 'app-shell.html'), shell)
// The Stripe return pages must load even if the rewrite is ever misconfigured,
// so they also exist as real files.
for (const p of ['payment-success', 'payment/success']) {
  mkdirSync(path.join(distDir, p), { recursive: true })
  writeFileSync(path.join(distDir, p, 'index.html'), shell)
}

const today = new Date().toISOString().slice(0, 10)
const sitemapUrls = ROUTES.flatMap((route) => {
  const href = (lng) => `${SITE_URL}${localizedPath(lng, route.path)}`
  const alts = route.translated === false ? '' : [
    ...LANG_CODES.map((lng) => `    <xhtml:link rel="alternate" hreflang="${lng}" href="${href(lng)}"/>`),
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${href('en')}"/>`,
  ].join('\n') + '\n'
  return langsOf(route).map((lng) =>
    `  <url>\n    <loc>${href(lng)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${route.changefreq}</changefreq>\n    <priority>${(lng === 'en' ? route.priority : route.priority * 0.8).toFixed(1)}</priority>\n${alts}  </url>`)
})
writeFileSync(
  path.join(distDir, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${sitemapUrls.join('\n')}\n</urlset>\n`
)

console.log(`prerender: wrote ${pages} pages (${ROUTES.length} routes) + app-shell.html + sitemap.xml`)
