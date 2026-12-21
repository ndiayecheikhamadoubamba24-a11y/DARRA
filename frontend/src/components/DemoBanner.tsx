import { Link, useLocation } from 'react-router-dom'

/** Bandeau affiché en permanence dans la version de démonstration. */
export default function DemoBanner() {
  const { pathname } = useLocation()
  const reset = async () => {
    const { resetDemo } = await import('../lib/demo/server')
    resetDemo()
    location.reload()
  }
  return (
    <div className="demo-banner" role="note">
      <strong>Version de démonstration</strong>
      <span>Données fictives · vos essais restent dans ce navigateur, rien n'est envoyé.</span>
      {!pathname.startsWith('/admin') ? (
        <Link to="/admin/connexion">Essayer l'espace des responsables →</Link>
      ) : (
        <button className="link-btn" onClick={reset}>Réinitialiser la démo</button>
      )}
    </div>
  )
}
