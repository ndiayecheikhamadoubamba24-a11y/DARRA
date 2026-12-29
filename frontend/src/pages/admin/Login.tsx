import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import LangSwitch from '../../components/LangSwitch'
import { Icon } from '../../components/Icon'
import { ErrorBox, Field, fieldError } from '../../components/ui'
import { homeOf, useAuth } from '../../lib/auth'
import { Logo } from '../../lib/settings'
import { useDocumentTitle } from '../../lib/useApi'
import { t } from '../../lib/i18n'

/** « Se connecter » : à gauche on entre avec son compte, à droite on demande à rejoindre le Daara. */
export default function Login() {
  useDocumentTitle(t('Se connecter'), null, true)
  const { user, login } = useAuth()
  const from = (useLocation().state as { from?: string } | null)?.from
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  // Un membre va toujours dans son espace ; un responsable retrouve la page demandée.
  if (user) return <Navigate to={user.role === 'membre' ? homeOf(user) : from ?? homeOf(user)} replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await login(email, password)
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }

  return (
    <div className="login-page">
      <div className="card login-card login-duo">
        <LangSwitch className="on-card" />
        <Logo className="logo" alt="Daara Touba Tenerife" width={96} height={96} />
        <div className="login-cols">
          <section className="stack">
            <div>
              <h1>{t('Se connecter avec son compte')}</h1>
              <p className="muted small">{t('Membres et responsables du Daara.')}</p>
            </div>
              <form className="stack" onSubmit={submit}>
                {!fieldError(error, 'email') && <ErrorBox error={error} />}
                <Field label={t('Adresse e-mail')} error={fieldError(error, 'email')}>
                  <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
                </Field>
                <Field label={t('Mot de passe')}>
                  <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
                </Field>
                <Link to="/admin/mot-de-passe-oublie" className="small" style={{ alignSelf: 'flex-end', marginTop: -6 }}>{t('Mot de passe oublié ?')}</Link>
                <button className="btn btn-lg btn-block" disabled={busy}>{busy ? t('Connexion…') : t('Se connecter')}</button>
              </form>
          </section>
          <section className="login-join">
            <h2>{t('Faire partie du Daara')}</h2>
            <p>{t("Vous n'êtes pas encore membre ? Envoyez votre demande en quelques minutes.")}</p>
            <ol>
              <li>{t('Vous répondez à quelques questions.')}</li>
              <li>{t('Un responsable examine votre demande.')}</li>
              <li>{t('Une fois acceptée, vous suivez vos cotisations en ligne.')}</li>
            </ol>
            <Link to="/adhesion" className="btn btn-gold btn-lg btn-block"><Icon name="user" size={19} /> {t('Faire partie du Daara')}</Link>
          </section>
        </div>
        <Link to="/" className="center small" style={{ display: 'block', paddingBottom: 18 }}>{t('← Retour au site')}</Link>
      </div>
    </div>
  )
}
