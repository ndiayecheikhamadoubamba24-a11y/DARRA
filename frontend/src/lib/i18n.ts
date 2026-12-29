import { ES } from './es'

/**
 * Langue du site : français ou espagnol. L'administration reste en français.
 * Les textes sont écrits en français dans les pages, et leur traduction est dans es.ts.
 */
export type Lang = 'fr' | 'es'
const KEY = 'dtt_lang'

/** Adresse partagée (?lang=es), puis dernier choix, puis langue du navigateur. */
function initialLang(): Lang {
  const asked = new URLSearchParams(location.search).get('lang')
  if (asked === 'fr' || asked === 'es') {
    localStorage.setItem(KEY, asked)
    return asked
  }
  const saved = localStorage.getItem(KEY)
  if (saved === 'fr' || saved === 'es') return saved
  return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'fr'
}

const chosen = initialLang()

/** Pages toujours en français : l'administration, sauf « mot de passe oublié » que les membres utilisent aussi. */
export const isFrenchOnly = (path: string) => /^\/admin(?!\/(mot-de-passe-oublie|nouveau-mot-de-passe))/.test(path)

export const lang = (): Lang => (isFrenchOnly(location.pathname) ? 'fr' : chosen)

/** Change la langue et recharge la page au même endroit. */
export function switchLang(to: Lang) {
  localStorage.setItem(KEY, to)
  const url = new URL(location.href)
  url.searchParams.delete('lang')
  history.replaceState(history.state, '', url)
  location.reload()
}

const fill = (s: string, vars?: Record<string, string | number>) =>
  vars ? s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? '')) : s

/** Texte de l'interface dans la langue du site. Une traduction oubliée est signalée à la compilation. */
export const t = (fr: keyof typeof ES, vars?: Record<string, string | number>) => fill(lang() === 'es' ? ES[fr] : fr, vars)

/** Texte venu du serveur, traduit s'il est connu. */
export const tServer = (fr: string) => (lang() === 'es' ? (ES as Record<string, string>)[fr] ?? fr : fr)
