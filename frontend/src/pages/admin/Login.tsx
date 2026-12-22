import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { Icon } from '../../components/Icon'
import { ErrorBox, Field, fieldError } from '../../components/ui'
import { DEMO } from '../../lib/api'
import { homeOf, useAuth } from '../../lib/auth'
import { Logo } from '../../lib/settings'
import { useDocumentTitle } from '../../lib/useApi'

/** « Se connecter » : à gauche on entre avec son compte, à droite on demande à rejoindre le Daara. */
export default function Login() {
  useDocumentTitle('Se connecter')
  const { user, login } = useAuth()
  const from = (useLocation().state as { from?: string } | null)?.from
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  // Un membre va toujours dans son espace ; un responsable retrouve la page demandée.
  if (user) return <Navigate to={user.role === 'membre' ? homeOf(user) : from ?? homeOf(user)} replace />

  const enter = async (mail: string, pass: string) => {
    setBusy(true)
    setError(null)
    try {
      await login(mail, pass)
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    enter(email, password)
  }

  return (
    <div className="login-page">
      <div className="card login-card login-duo">
        <Logo className="logo" alt="Daara Touba Tenerife" width={96} height={96} />
        <div className="login-cols">
          <section className="stack">
            <div>
              <h1>Se connecter avec son compte</h1>
              <p className="muted small">Membres et responsables du Daara.</p>
            </div>
            {DEMO ? (
              <div className="stack">
                <div className="alert alert-info small">Démonstration : choisissez un rôle pour entrer, sans mot de passe.</div>
                {[
                  ['admin@demo.daara', 'Entrer comme responsable principal'],
                  ['tresorier@demo.daara', 'Entrer comme trésorier'],
                  ['editeur@demo.daara', 'Entrer comme éditeur'],
                ].map(([mail, label]) => (
                  <button key={mail} type="button" className="btn btn-gold btn-block" disabled={busy} onClick={() => enter(mail, 'demo')}>{label}</button>
                ))}
              </div>
            ) : (
              <form className="stack" onSubmit={submit}>
                {!fieldError(error, 'email') && <ErrorBox error={error} />}
                <Field label="Adresse e-mail" error={fieldError(error, 'email')}>
                  <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
                </Field>
                <Field label="Mot de passe">
                  <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
                </Field>
                <Link to="/admin/mot-de-passe-oublie" className="small" style={{ alignSelf: 'flex-end', marginTop: -6 }}>Mot de passe oublié ?</Link>
                <button className="btn btn-lg btn-block" disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'}</button>
              </form>
            )}
          </section>
          <section className="login-join">
            <h2>Faire partie du Daara</h2>
            <p>Vous n'êtes pas encore membre ? Envoyez votre demande en quelques minutes.</p>
            <ol>
              <li>Vous répondez à quelques questions.</li>
              <li>Un responsable examine votre demande.</li>
              <li>Une fois acceptée, vous suivez vos cotisations en ligne.</li>
            </ol>
            <Link to="/adhesion" className="btn btn-gold btn-lg btn-block"><Icon name="user" size={19} /> Faire partie du Daara</Link>
          </section>
        </div>
        <Link to="/" className="center small" style={{ display: 'block', paddingBottom: 18 }}>← Retour au site</Link>
      </div>
    </div>
  )
}
