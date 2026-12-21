import { useSetting } from '../../lib/settings'
import { useDocumentTitle } from '../../lib/useApi'

export default function About() {
  useDocumentTitle('À propos')
  const history = useSetting('about_history')
  const values = useSetting('about_values')
  const mission = useSetting('about_mission')
  const orga = useSetting('about_organization')

  return (
    <>
      <div className="page-hero">
        <div className="container">
          <div className="eyebrow" style={{ color: 'var(--gold-500)' }}>Qui sommes-nous</div>
          <h1>À propos du Daara</h1>
        </div>
      </div>
      <section className="section">
        <div className="container stack">
          {history && (
            <div className="prose">
              <h2>Notre histoire</h2>
              <p className="pre">{history}</p>
            </div>
          )}
          {values && (
            <div>
              <h2>Nos valeurs</h2>
              <div className="values">
                {values.split('\n').filter((v) => v.trim()).map((v) => <div key={v} className="value-item">{v}</div>)}
              </div>
            </div>
          )}
          <div className="grid-2" style={{ marginTop: 32 }}>
            {mission && (
              <div className="card card-body">
                <h3>Notre mission</h3>
                <p className="pre" style={{ margin: 0 }}>{mission}</p>
              </div>
            )}
            {orga && (
              <div className="card card-body">
                <h3>Notre organisation</h3>
                <p className="pre" style={{ margin: 0 }}>{orga}</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  )
}
