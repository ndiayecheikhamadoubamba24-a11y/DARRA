import { useState } from 'react'
import { useToast } from '../../components/ui'
import { api } from '../../lib/api'
import type { Settings } from '../../lib/types'

const SLOTS = [
  { key: 'logo', label: 'Logo du Daara', hint: 'Image carrée, fond transparent de préférence (PNG).', shape: 'round' },
  { key: 'hero_image', label: "Grande image de l'accueil", hint: 'Photo horizontale (paysage), au moins 1600 px de large.', shape: 'wide' },
  { key: 'about_image', label: 'Image de « Qui sommes-nous »', hint: 'Photo du Daara ou de la communauté.', shape: 'wide' },
] as const

/** Envoi du logo et des grandes images du site. */
export default function SiteImages({ values, onChange }: { values: Settings; onChange: (s: Settings) => void }) {
  const toast = useToast()
  const [busy, setBusy] = useState<string | null>(null)

  const send = async (key: string, file: File | null) => {
    setBusy(key)
    const fd = new FormData()
    if (file) fd.append(key, file)
    else fd.append(`remove_${key}`, '1')
    try {
      onChange(await api.post<Settings>('/admin/settings/images', fd))
      toast(file ? 'Image enregistrée.' : 'Image retirée.')
    } catch (e) {
      toast((e as Error).message, true)
    } finally {
      setBusy(null)
    }
  }

  return (
    <section className="card card-body stack">
      <h3 style={{ margin: 0 }}>Images du site</h3>
      <p className="muted small" style={{ margin: 0 }}>Les images apparaissent sur le site dès leur envoi. Sans image, le site garde son style vert et or.</p>
      <div className="grid-3">
        {SLOTS.map((s) => {
          const url = values[`${s.key}_url`]
          return (
            <div key={s.key} className="stack" style={{ gap: 8 }}>
              <strong>{s.label}</strong>
              <div className={`image-slot ${s.shape}`}>
                {url ? <img src={url} alt="" /> : <span className="muted small">{s.key === 'logo' ? 'Logo actuel par défaut' : 'Aucune image'}</span>}
              </div>
              <span className="muted small">{s.hint}</span>
              <div className="row">
                <label className="btn btn-ghost btn-sm">
                  {busy === s.key ? 'Envoi…' : url ? 'Remplacer' : 'Choisir une image'}
                  <input type="file" accept="image/*" className="visually-hidden" disabled={!!busy}
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) send(s.key, f); e.target.value = '' }} />
                </label>
                {url && <button type="button" className="btn btn-danger btn-sm" disabled={!!busy} onClick={() => send(s.key, null)}>Retirer</button>}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
