import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ErrorBox, Field, fieldError } from '../../components/ui'
import { api } from '../../lib/api'
import { Logo } from '../../lib/settings'
import { useDocumentTitle } from '../../lib/useApi'

function Shell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="login-page">
      <div className="card card-body login-card stack" style={{ paddingTop: 0, marginTop: 60 }}>
        <Logo className="logo" alt="Daara Touba Tenerife" width={96} height={96} />
        <h1 className="center" style={{ fontSize: '1.4rem', margin: 0 }}>{title}</h1>
        {children}
      </div>
    </div>
  )
}

/** « Mot de passe oublié » : on demande un lien par e-mail. */
export function ForgotPassword() {
  useDocumentTitle('Mot de passe oublié')
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState<string | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const res = await api.post<{ message: string }>('/auth/forgot-password', { email })
      setSent(res.message)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell title="Mot de passe oublié">
      {sent ? (
        <>
          <div className="alert alert-success" role="status">{sent}</div>
          <Link to="/admin/connexion" className="btn btn-block">Retour à la connexion</Link>
        </>
      ) : (
        <form className="stack" onSubmit={submit}>
          <p className="muted small center" style={{ margin: 0 }}>
            Indiquez l'adresse e-mail de votre compte. Vous recevrez un lien pour choisir un nouveau mot de passe.
          </p>
          {!fieldError(error, 'email') && <ErrorBox error={error} />}
          <Field label="Adresse e-mail" error={fieldError(error, 'email')}>
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" autoFocus />
          </Field>
          <button className="btn btn-lg btn-block" disabled={busy}>{busy ? 'Envoi…' : 'Recevoir le lien'}</button>
          <Link to="/admin/connexion" className="center small">← Retour à la connexion</Link>
        </form>
      )}
    </Shell>
  )
}

/** Page ouverte depuis le lien de l'e-mail : choix du nouveau mot de passe. */
export function ResetPassword() {
  useDocumentTitle('Nouveau mot de passe')
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const email = params.get('email') ?? ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [done, setDone] = useState<string | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  if (!token || !email) {
    return (
      <Shell title="Lien incomplet">
        <div className="alert alert-error">Ce lien est incomplet. Ouvrez le lien reçu par e-mail en entier, ou demandez-en un nouveau.</div>
        <Link to="/admin/mot-de-passe-oublie" className="btn btn-block">Demander un nouveau lien</Link>
      </Shell>
    )
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const res = await api.post<{ message: string }>('/auth/reset-password', { token, email, password, password_confirmation: confirm })
      setDone(res.message)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  const linkProblem = fieldError(error, 'email')

  return (
    <Shell title="Nouveau mot de passe">
      {done ? (
        <>
          <div className="alert alert-success" role="status">{done}</div>
          <Link to="/admin/connexion" className="btn btn-lg btn-block">Se connecter</Link>
        </>
      ) : (
        <form className="stack" onSubmit={submit}>
          <p className="muted small center" style={{ margin: 0 }}>Compte : <strong>{email}</strong></p>
          {linkProblem ? (
            <>
              <div className="alert alert-error" role="alert">{linkProblem}</div>
              <Link to="/admin/mot-de-passe-oublie" className="btn btn-block">Demander un nouveau lien</Link>
            </>
          ) : !fieldError(error, 'password') && <ErrorBox error={error} />}
          <Field label="Nouveau mot de passe" hint="8 caractères minimum" error={fieldError(error, 'password')}>
            <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" autoFocus />
          </Field>
          <Field label="Confirmer le mot de passe">
            <input className="input" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={8} autoComplete="new-password" />
          </Field>
          {confirm && password !== confirm && <div className="small" style={{ color: 'var(--danger, #b42318)' }}>Les deux mots de passe ne sont pas identiques.</div>}
          <button className="btn btn-lg btn-block" disabled={busy || password !== confirm}>{busy ? 'Enregistrement…' : 'Enregistrer le mot de passe'}</button>
        </form>
      )}
    </Shell>
  )
}
