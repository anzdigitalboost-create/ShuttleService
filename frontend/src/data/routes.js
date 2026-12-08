// SEO route manifest — consumed by scripts/prerender.mjs at build time to emit
// a static, crawlable index.html per route and per language (page content,
// unique title, description, canonical, hreflang) plus sitemap.xml. Titles and descriptions come from the
// English locale, so they cannot drift from what <PageMeta> shows.
import en from '../locales/en.js'
import siteConfig from '../config/siteConfig.js'
import { PAGES, AREAS } from './site.js'

const fill = (s, vars = {}) =>
  String(s).replace(/{{(\w+)}}/g, (_, k) => (k === 'brand' ? siteConfig.siteName : vars[k] ?? ''))

// `keys` name the same text in the locale files, so the prerender step can
// write each page's head in every language. `translated: false` marks a page
// that exists in English only; `body: false` one whose content is not
// prerendered (loaded on demand, mirrored from the platform).
const page = (path, meta, priority, changefreq = 'monthly', extra = {}) => ({
  path, title: meta.title ? fill(meta.title) : null, desc: fill(meta.desc), priority, changefreq, ...extra,
})
const keys = (base) => ({ titleKey: `${base}.title`, descKey: `${base}.desc` })

export const ROUTES = [
  page('/', { title: null, desc: en.meta.home.desc }, 1.0, 'weekly', { descKey: 'meta.home.desc' }),
  ...PAGES.map((p) => page(p.path, en.meta[p.id], 0.9, 'monthly', keys(`meta.${p.id}`))),
  // The booking page is mirrored from the platform and is English only.
  page('/book-now', { title: 'Book a Shuttle Online', desc: 'Book your shuttle in 60 seconds. Live fixed pricing, secure card payment and instant email confirmation.' }, 0.9, 'monthly', { translated: false, body: false }),
  // Fixed-price day tours, mirrored from the platform (English only).
  page('/hobbiton-tours', { title: 'Private Hobbiton Day Tours from Auckland', desc: 'Private Hobbiton day tours from anywhere in Auckland from $650 per vehicle, GST included. Add the Waitomo Glowworm Caves. Book and pay online.' }, 0.8, 'monthly', { translated: false, body: false }),
  // Area pages are templated: the prerender step fills area.metaTitle and
  // area.metaDesc with each language's own name, drive time and suburbs.
  ...Object.entries(AREAS).map(([slug, a]) => {
    const vars = { name: en.areas[slug].name, time: fill(en.common.minutes, { range: a.driveTime }), suburbs: a.suburbs.slice(0, 4).join(', ') }
    return { path: `/areas/${slug}`, title: fill(en.area.metaTitle, vars), desc: fill(en.area.metaDesc, vars), priority: 0.8, changefreq: 'monthly', titleKey: 'area.metaTitle', descKey: 'area.metaDesc', area: slug }
  }),
  page('/about', en.meta.about, 0.5, 'yearly', keys('meta.about')),
  page('/contact', en.meta.contact, 0.5, 'yearly', keys('meta.contact')),
  page('/terms-and-conditions', en.meta.terms, 0.3, 'yearly', { translated: false }),
  page('/privacy-policy', en.meta.privacy, 0.3, 'yearly', { translated: false }),
]

// Pages with no language versions: English-only routes plus the Stripe return
// pages. The language switcher must not reload these (see LanguageSelector).
export const UNTRANSLATED_PATHS = [
  ...ROUTES.filter((r) => r.translated === false).map((r) => r.path),
  '/payment-success',
  '/payment/success',
]
