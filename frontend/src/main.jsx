import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import App from './App'
import './styles/index.css'
import { ready } from './i18n'
import { PREFIXED, pathLang, localizedPath } from './lib/lang'

// Old-style language links (/services?lang=ja) move to the language's own
// page (/ja/services), keeping any other query parameters.
function redirectLegacyLangLink() {
  const { pathname, search, hash } = window.location
  const params = new URLSearchParams(search)
  const requested = params.get('lang')
  if (!requested) return false
  params.delete('lang')
  const rest = params.toString()
  const target = PREFIXED.includes(requested) && pathLang(pathname) === 'en'
    ? localizedPath(requested, pathname)
    : pathname
  window.location.replace(`${target}${rest ? `?${rest}` : ''}${hash}`)
  return true
}

if (!redirectLegacyLangLink()) {
  // Under /ja, /zh, … the router treats the prefix as its base, so every link
  // and route in the app stays inside that language without knowing about it.
  const lng = pathLang(window.location.pathname)
  const basename = lng === 'en' ? undefined : `/${lng}`

  ready.then(() => {
    ReactDOM.createRoot(document.getElementById('root')).render(
      <React.StrictMode>
        <HelmetProvider>
          <BrowserRouter basename={basename}>
            <App />
          </BrowserRouter>
        </HelmetProvider>
      </React.StrictMode>
    )
  })
}
