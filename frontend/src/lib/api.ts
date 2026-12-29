import { lang, t } from './i18n'

const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
const TOKEN_KEY = 'dtt_token'

export class ApiError extends Error {
  status: number
  errors: Record<string, string[]>
  constructor(status: number, message: string, errors: Record<string, string[]> = {}) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

export const token = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

let onUnauthorized: (() => void) | null = null
export const setUnauthorizedHandler = (fn: () => void) => {
  onUnauthorized = fn
}

type Body = Record<string, unknown> | FormData | undefined

async function request<T>(method: string, path: string, body?: Body): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json', 'Accept-Language': lang() }
  const bearer = token.get()
  if (bearer) headers.Authorization = `Bearer ${bearer}`

  let payload: BodyInit | undefined
  if (body instanceof FormData) {
    // Laravel ne lit pas les fichiers envoyés en PUT : on simule avec _method.
    if (method !== 'POST') {
      body.append('_method', method)
      method = 'POST'
    }
    payload = body
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  const res = await fetch(`${BASE}/api${path}`, { method, headers, body: payload })

  if (res.status === 204) return undefined as T
  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    if (res.status === 401 && bearer) {
      token.clear()
      onUnauthorized?.()
    }
    const msg =
      data?.message && res.status !== 422
        ? data.message
        : res.status === 422
          ? t('Certaines informations sont à corriger.')
          : res.status === 429
            ? t('Trop de tentatives. Patientez une minute.')
            : t('Une erreur est survenue. Réessayez.')
    throw new ApiError(res.status, res.status === 422 && data?.message && !data?.errors ? data.message : msg, data?.errors ?? {})
  }
  return data as T
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: Body) => request<T>('POST', path, body),
  put: <T>(path: string, body?: Body) => request<T>('PUT', path, body),
  del: <T>(path: string) => request<T>('DELETE', path),
}

/** Téléchargement d'un fichier protégé (reçu PDF, export Excel). */
export async function download(path: string, fallbackName: string) {
  const res = await fetch(`${BASE}/api${path}`, {
    headers: { Authorization: `Bearer ${token.get() ?? ''}` },
  })
  if (!res.ok) throw new ApiError(res.status, t('Le téléchargement a échoué.'))
  const blob = await res.blob()
  const cd = res.headers.get('content-disposition') ?? ''
  const name = /filename="?([^";]+)"?/.exec(cd)?.[1] ?? fallbackName
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Image protégée (photo de membre) -> URL locale. */
export async function protectedImage(path: string): Promise<string | null> {
  const res = await fetch(`${BASE}/api${path}`, {
    headers: { Authorization: `Bearer ${token.get() ?? ''}` },
  })
  if (!res.ok) return null
  return URL.createObjectURL(await res.blob())
}
