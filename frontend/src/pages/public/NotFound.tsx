import { Logo } from '../../lib/settings'
import { Link } from 'react-router-dom'
import { useDocumentTitle } from '../../lib/useApi'

export default function NotFound() {
  useDocumentTitle('Page introuvable', null, true)
  return (
    <section className="section">
      <div className="container center">
        <Logo alt="" width={96} height={96} style={{ margin: '0 auto 16px' }} />
        <h1>Page introuvable</h1>
        <p className="muted">Cette page n'existe pas ou n'est plus disponible.</p>
        <Link to="/" className="btn">Retour à l'accueil</Link>
      </div>
    </section>
  )
}
