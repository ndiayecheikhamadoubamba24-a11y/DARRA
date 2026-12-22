import { Logo } from '../../lib/settings'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ErrorBox, Field, fieldError } from '../../components/ui'
import { DEMO } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { useDocumentTitle } from '../../lib/useApi'

export default function Login() {
  useDocumentTitle('Connexion')
  const { user, login } = useAuth()
  const nav = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/admin'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={from} replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await login(email, password)
      nav(from, { replace: true })
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-page">
      <form className="card card-body login-card stack" onSubmit={submit} style={{ paddingTop: 0, marginTop: 60 }}>
        <Logo className="logo" alt="Daara Touba Tenerife" width={96} height={96} />
        <div className="center">
          <h1 style={{ fontSize: '1.4rem', marginBottom: 4 }}>Espace des responsables</h1>
          <p className="muted small" style={{ margin: 0 }}>Daara Touba Tenerife</p>
        </div>
        {DEMO && (
          <div className="stack" style={{ marginTop: 4 }}>
            <div className="alert alert-info small">Démonstration : choisissez un rôle pour entrer, sans mot de passe.</div>
            {[
              ['admin@demo.daara', 'Entrer comme responsable principal'],
              ['tresorier@demo.daara', 'Entrer comme trésorier'],
              ['editeur@demo.daara', 'Entrer comme éditeur'],
            ].map(([mail, label]) => (
              <button key={mail} type="button" className="btn btn-gold btn-block" disabled={busy} onClick={async () => {
                setBusy(true)
                try { await login(mail, 'demo'); nav('/admin', { replace: true }) } catch (err) { setError(err); setBusy(false) }
              }}>{label}</button>
            ))}
            <a href="/" className="center small">← Retour au site</a>
          </div>
        )}
        {!DEMO && !fieldError(error, 'email') && <ErrorBox error={error} />}
        {!DEMO && <>
        <Field label="Adresse e-mail" error={fieldError(error, 'email')}>
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" autoFocus />
        </Field>
        <Field label="Mot de passe">
          <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </Field>
        <Link to="/admin/mot-de-passe-oublie" className="small" style={{ alignSelf: 'flex-end', marginTop: -6 }}>Mot de passe oublié ?</Link>
        <button className="btn btn-lg btn-block" disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'}</button>
        <a href="/" className="center small">← Retour au site</a>
        </>}
      </form>
    </div>
  )
}
