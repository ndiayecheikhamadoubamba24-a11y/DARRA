import { useCallback, useEffect, useState } from 'react'
import { api, ApiError } from './api'
import { isFrenchOnly, lang, t } from './i18n'

/** Charge une ressource GET ; `reload()` la recharge. `path = null` désactive le chargement. */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [loading, setLoading] = useState(!!path)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!path) return
    let alive = true
    setLoading(true)
    api
      .get<T>(path)
      .then((d) => {
        if (alive) {
          setData(d)
          setError(null)
        }
      })
      .catch((e: ApiError) => alive && setError(e))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [path, tick])

  const reload = useCallback(() => setTick((t) => t + 1), [])
  return { data, error, loading, reload, setData }
}

/** Balise de l'en-tête, créée si elle n'existe pas ; valeur vide : balise retirée. */
function setTag(selector: string, tag: 'meta' | 'link', key: [string, string], attr: string, value: string) {
  let el = document.head.querySelector(selector)
  if (!value) return el?.remove()
  if (!el) {
    el = document.createElement(tag)
    el.setAttribute(...key)
    document.head.append(el)
  }
  el.setAttribute(attr, value)
}

const HOME_TITLE = 'Daara Touba Tenerife · Daara mouride à Tenerife, Espagne'
const HOME_DESCRIPTION = 'Daara mouride à Tenerife, en Espagne : cours de Coran, khassaïdes, enseignement de Cheikh Ahmadou Bamba, Magal de Touba et entraide. Rejoignez-nous.'

/** Titre de l'onglet et informations lues par Google (description, adresse de référence, versions française et espagnole). */
export function useDocumentTitle(title: string, description?: string | null, hidden = false) {
  useEffect(() => {
    document.documentElement.lang = lang()
    document.title = title ? `${title} · Daara Touba Tenerife` : t(HOME_TITLE)
    setTag('meta[name="description"]', 'meta', ['name', 'description'], 'content', description || t(HOME_DESCRIPTION))
    // Les filtres et la recherche ne sont pas des pages à part, sauf « Actualités ».
    const news = new URLSearchParams(location.search).get('type') === 'actualite' && location.pathname === '/activites'
    const page = location.origin + location.pathname
    const fr = page + (news ? '?type=actualite' : '')
    const es = page + (news ? '?type=actualite&lang=es' : '?lang=es')
    const alone = hidden || isFrenchOnly(location.pathname)
    setTag('link[rel="canonical"]', 'link', ['rel', 'canonical'], 'href', hidden ? '' : lang() === 'es' ? es : fr)
    for (const [code, url] of [['fr', fr], ['es', es], ['x-default', fr]]) {
      setTag(`link[hreflang="${code}"]`, 'link', ['hreflang', code], 'href', alone ? '' : url)
      document.head.querySelector(`link[hreflang="${code}"]`)?.setAttribute('rel', 'alternate')
    }
    setTag('meta[name="robots"]', 'meta', ['name', 'robots'], 'content', hidden ? 'noindex' : '')
  }, [title, description, hidden])
}
