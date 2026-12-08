import { useState, useRef, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Globe, ChevronDown } from 'lucide-react'
import { SUPPORTED_LANGUAGES } from '../i18n'
import { cn } from '../lib/cn'
import { localizedPath, stripLang } from '../lib/lang'
import { UNTRANSLATED_PATHS } from '../data/routes'

// Each language has its own URL, so switching language is a page navigation.
// The choice is also remembered, so an unprefixed link later opens in it.
//
// Pages that exist in English only (booking, payment, Terms, Privacy) have no
// other URL to go to, and a reload there would wipe a half-filled booking
// form. On those the language changes in place: the menu and footer switch,
// the page stays put.
function switchLanguage(code, i18n, inPlace) {
  try { window.localStorage.setItem('i18nextLng', code) } catch { /* private mode */ }
  if (inPlace) return i18n.changeLanguage(code)
  const { pathname, search, hash } = window.location
  window.location.assign(`${localizedPath(code, stripLang(pathname))}${search}${hash}`)
}

export default function LanguageSelector({ light = false }) {
  const { i18n, t } = useTranslation()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const { pathname } = useLocation() // route path, without the language prefix
  const inPlace = UNTRANSLATED_PATHS.includes(pathname)

  const current = SUPPORTED_LANGUAGES.find((l) => i18n.language?.startsWith(l.code)) || SUPPORTED_LANGUAGES[0]

  useEffect(() => {
    function onClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          'flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors',
          light ? 'text-white/90 hover:text-white hover:bg-white/10' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
        )}
        aria-label={t('common.language')}
      >
        <Globe className="w-4 h-4" />
        <span>{current.flag} {current.nativeName}</span>
        <ChevronDown className={cn('w-3.5 h-3.5 transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 bg-white rounded-xl shadow-xl border border-gray-100 py-2 min-w-[160px] z-50">
          {SUPPORTED_LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              onClick={() => { setOpen(false); if (lang.code !== current.code) switchLanguage(lang.code, i18n, inPlace) }}
              className={cn(
                'w-full text-left px-4 py-2.5 text-sm transition-colors flex items-center gap-2.5',
                current.code === lang.code ? 'text-brand font-semibold bg-brand/5' : 'text-gray-700 hover:bg-gray-50'
              )}
            >
              <span>{lang.flag}</span>
              <span>{lang.nativeName}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
