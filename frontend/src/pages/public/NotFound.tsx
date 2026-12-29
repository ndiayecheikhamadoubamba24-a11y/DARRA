import { Logo } from '../../lib/settings'
import { Link } from 'react-router-dom'
import { useDocumentTitle } from '../../lib/useApi'
import { t } from '../../lib/i18n'

export default function NotFound() {
  useDocumentTitle(t('Page introuvable'), null, true)
  return (
    <section className="section">
      <div className="container center">
        <Logo alt="" width={96} height={96} style={{ margin: '0 auto 16px' }} />
        <h1>{t('Page introuvable')}</h1>
        <p className="muted">{t("Cette page n'existe pas ou n'est plus disponible.")}</p>
        <Link to="/" className="btn">{t("Retour à l'accueil")}</Link>
      </div>
    </section>
  )
}
