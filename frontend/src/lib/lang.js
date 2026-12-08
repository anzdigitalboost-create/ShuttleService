// Language URLs. English lives at the bare path (/services); every other
// language has its own path prefix (/ja/services) so each translation is a
// separate static page that search engines can read without running scripts.
export const LANG_CODES = ['en', 'zh', 'ja', 'ko', 'es', 'fr']
export const PREFIXED = LANG_CODES.filter((l) => l !== 'en')

/** Language named by a URL path, or 'en' when it has no language prefix. */
export function pathLang(pathname) {
  const first = String(pathname || '').split('/')[1]
  return PREFIXED.includes(first) ? first : 'en'
}

/** The same path without its language prefix: /ja/services -> /services. */
export function stripLang(pathname) {
  const lng = pathLang(pathname)
  if (lng === 'en') return pathname || '/'
  return pathname.slice(lng.length + 1) || '/'
}

/** A route path in a given language: ('ja', '/services') -> /ja/services. */
export function localizedPath(lng, routePath) {
  const clean = routePath === '/' ? '' : routePath
  return lng === 'en' ? (clean || '/') : `/${lng}${clean}`
}
