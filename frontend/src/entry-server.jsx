// Build-time renderer used by scripts/prerender.mjs. It renders one route in
// one language to an HTML string, so every page ships with its real content
// instead of an empty shell. Never loaded in the browser.
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import i18n from './i18n'
import App from './App'
import { localizedPath } from './lib/lang'
import zh from './locales/zh.js'
import ja from './locales/ja.js'
import ko from './locales/ko.js'
import es from './locales/es.js'
import fr from './locales/fr.js'

const BUNDLES = { zh, ja, ko, es, fr }
for (const [lng, bundle] of Object.entries(BUNDLES)) {
  i18n.addResourceBundle(lng, 'translation', bundle, true, true)
}

export async function render(routePath, lng) {
  await i18n.changeLanguage(lng)
  const html = renderToString(
    <HelmetProvider context={{}}>
      <StaticRouter location={localizedPath(lng, routePath)} basename={lng === 'en' ? undefined : `/${lng}`}>
        <App />
      </StaticRouter>
    </HelmetProvider>
  )
  return { html, t: (key, options) => i18n.t(key, options) }
}
