import { Link } from 'react-router-dom'
import type { Highlight } from '../lib/types'

/** Lien interne (/contact) ou externe (https://…). */
function SmartLink({ to, children }: { to: string; children: React.ReactNode }) {
  if (/^https?:\/\//.test(to)) {
    return <a className="btn btn-lg feature-btn" href={to} target="_blank" rel="noreferrer">{children}</a>
  }
  return <Link className="btn btn-lg feature-btn" to={to}>{children}</Link>
}

/**
 * Sections de l'accueil : une image et son texte, en alternance
 * (image à gauche puis à droite), avec un cadre doré et une apparition en 3D.
 */
export default function Showcase({ items }: { items: Highlight[] }) {
  if (!items.length) return null
  return (
    <div className="showcase">
      {items.map((h, i) => (
        <section key={h.id} className={`feature ${i % 2 ? 'reverse' : ''} ${i % 2 ? 'tone-b' : 'tone-a'}`}>
          <div className="container feature-grid">
            <div className="feature-media">
              <span className="feature-frame" aria-hidden="true" />
              {h.image_url ? <img src={h.image_url} alt={h.title} loading={i < 2 ? 'eager' : 'lazy'} /> : <div className="feature-placeholder" />}
              <span className="feature-index" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            </div>
            <div className="feature-text">
              {h.eyebrow && <div className="eyebrow">{h.eyebrow}</div>}
              <h2>{h.title}</h2>
              <span className="feature-rule" aria-hidden="true" />
              {h.body?.split(/\n{2,}/).map((para, k) => <p key={k} className="pre">{para}</p>)}
              {h.link_url && <SmartLink to={h.link_url}>{h.link_label || 'En savoir plus'} <span aria-hidden="true">→</span></SmartLink>}
            </div>
          </div>
        </section>
      ))}
    </div>
  )
}
