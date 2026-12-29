import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { ApiError } from '../lib/api'
import { STATUS_LABEL } from '../lib/format'
import type { MemberStatus } from '../lib/types'
import { t } from '../lib/i18n'

export const Spinner = () => <div className="spinner" role="status" aria-label={t('Chargement')} />

export const Empty = ({ children }: { children: ReactNode }) => <div className="empty">{children}</div>

export function ErrorBox({ error }: { error: unknown }) {
  if (!error) return null
  const msg = error instanceof Error ? error.message : String(error)
  return <div className="alert alert-error" role="alert">{msg}</div>
}

/** Erreur de validation d'un champ renvoyée par Laravel. */
export const fieldError = (error: unknown, name: string) =>
  error instanceof ApiError ? error.errors[name]?.[0] : undefined

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>
        {label} {hint && <em className="hint">· {hint}</em>}
      </span>
      {children}
      {error && <span className="error-text">{error}</span>}
    </label>
  )
}

export function StatusBadge({ status }: { status?: MemberStatus }) {
  if (!status) return null
  const cls = status === 'a_jour' ? 'badge-ok' : status === 'en_retard' ? 'badge-late' : 'badge-off'
  return <span className={`badge ${cls}`}>{t(STATUS_LABEL[status])}</span>
}

export function Pager({ page, last, onChange }: { page: number; last: number; onChange: (p: number) => void }) {
  if (last <= 1) return null
  return (
    <nav className="pager" aria-label={t('Pagination')}>
      <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>{t('← Précédent')}</button>
      <span className="muted small">{t('Page {page} / {last}', { page, last })}</span>
      <button className="btn btn-ghost btn-sm" disabled={page >= last} onClick={() => onChange(page + 1)}>{t('Suivant →')}</button>
    </nav>
  )
}

export function Modal({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <header>
          <h2>{title}</h2>
          <span className="spacer" />
          <button className="icon-btn" onClick={onClose} aria-label={t('Fermer')}>✕</button>
        </header>
        <div className="body">{children}</div>
        {footer && <footer>{footer}</footer>}
      </div>
    </div>
  )
}

type Toast = { text: string; error?: boolean } | null
const ToastCtx = createContext<(text: string, error?: boolean) => void>(() => undefined)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast>(null)
  const show = useCallback((text: string, error = false) => setToast({ text, error }), [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(t)
  }, [toast])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {toast && <div className={`toast ${toast.error ? 'error' : ''}`} role="status">{toast.text}</div>}
    </ToastCtx.Provider>
  )
}
// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastCtx)

export const SearchIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
  </svg>
)

export const MenuIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
)

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('')
}
