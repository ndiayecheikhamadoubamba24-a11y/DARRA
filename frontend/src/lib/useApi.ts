import { useCallback, useEffect, useState } from 'react'
import { api, ApiError } from './api'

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
const defaultDescription = document.head.querySelector('meta[name="description"]')?.getAttribute('content') ?? ''

/** Titre de l'onglet et informations lues par Google (description, adresse de référence). */
export function useDocumentTitle(title: string, description?: string | null, hidden = false) {
  useEffect(() => {
    document.title = title ? `${title} · Daara Touba Tenerife` : HOME_TITLE
    setTag('meta[name="description"]', 'meta', ['name', 'description'], 'content', description || defaultDescription)
    // Les filtres et la recherche ne sont pas des pages à part, sauf « Actualités ».
    const news = new URLSearchParams(location.search).get('type') === 'actualite' && location.pathname === '/activites'
    setTag('link[rel="canonical"]', 'link', ['rel', 'canonical'], 'href',
      hidden ? '' : location.origin + location.pathname + (news ? '?type=actualite' : ''))
    setTag('meta[name="robots"]', 'meta', ['name', 'robots'], 'content', hidden ? 'noindex' : '')
  }, [title, description, hidden])
}
