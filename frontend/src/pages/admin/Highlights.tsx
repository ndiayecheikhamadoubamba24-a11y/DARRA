import { useState, type FormEvent } from 'react'
import { Empty, ErrorBox, Field, fieldError, Modal, Spinner, useToast } from '../../components/ui'
import { api } from '../../lib/api'
import type { Highlight } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

const LINKS = [
  ['', 'Aucun bouton'],
  ['/activites', 'Activités'],
  ['/activites?type=actualite', 'Actualités'],
  ['/photos', 'Photos'],
  ['/videos', 'Vidéos'],
  ['/qui-sommes-nous', 'Qui sommes-nous'],
  ['/contact', 'Contact'],
] as const

function HighlightModal({ item, onClose, onSaved }: { item?: Highlight; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    eyebrow: item?.eyebrow ?? '', title: item?.title ?? '', body: item?.body ?? '',
    link_label: item?.link_label ?? '', link_url: item?.link_url ?? '', visible: item?.visible ?? true,
  })
  const [image, setImage] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(item?.image_url ?? null)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })
  const customLink = !!form.link_url && !LINKS.some(([v]) => v === form.link_url)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const fd = new FormData()
    fd.append('eyebrow', form.eyebrow)
    fd.append('title', form.title)
    fd.append('body', form.body)
    fd.append('link_url', form.link_url)
    fd.append('link_label', form.link_url ? form.link_label : '')
    fd.append('visible', form.visible ? '1' : '0')
    if (image) fd.append('image', image)
    try {
      if (item) await api.put(`/admin/highlights/${item.id}`, fd)
      else await api.post('/admin/highlights', fd)
      onSaved()
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }

  return (
    <Modal title={item ? 'Modifier la section' : 'Nouvelle section'} onClose={onClose}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Annuler</button><button form="hl-form" className="btn" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button></>}>
      <form id="hl-form" onSubmit={submit} className="stack">
        <ErrorBox error={error} />
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div className="image-slot" style={{ width: 120, aspectRatio: '4 / 5', flex: 'none' }}>
            {preview ? <img src={preview} alt="" /> : <span className="muted small">Image</span>}
          </div>
          <Field label="Image" hint={item ? 'laisser vide pour garder la même' : 'photo en hauteur de préférence'} error={fieldError(error, 'image')}>
            <input className="input" type="file" accept="image/*" required={!item} onChange={(e) => {
              const f = e.target.files?.[0] ?? null
              setImage(f)
              setPreview(f ? URL.createObjectURL(f) : item?.image_url ?? null)
            }} />
          </Field>
        </div>
        <Field label="Petit titre" hint="au-dessus du titre, ex. : Nos valeurs">
          <input className="input" value={form.eyebrow} onChange={set('eyebrow')} />
        </Field>
        <Field label="Titre" error={fieldError(error, 'title')}>
          <input className="input" value={form.title} onChange={set('title')} required />
        </Field>
        <Field label="Texte" hint="laissez une ligne vide entre les paragraphes" error={fieldError(error, 'body')}>
          <textarea className="input" rows={6} value={form.body} onChange={set('body')} />
        </Field>
        <div className="grid-2">
          <Field label="Bouton vers">
            <select className="input" value={customLink ? 'autre' : form.link_url} onChange={(e) => setForm({ ...form, link_url: e.target.value === 'autre' ? 'https://' : e.target.value })}>
              {LINKS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              <option value="autre">Autre adresse…</option>
            </select>
          </Field>
          {form.link_url && (
            <Field label="Texte du bouton">
              <input className="input" value={form.link_label} onChange={set('link_label')} placeholder="En savoir plus" />
            </Field>
          )}
        </div>
        {customLink && (
          <Field label="Adresse du lien" error={fieldError(error, 'link_url')}>
            <input className="input" value={form.link_url} onChange={set('link_url')} placeholder="https://…" />
          </Field>
        )}
        <label className="checkbox"><input type="checkbox" checked={form.visible} onChange={(e) => setForm({ ...form, visible: e.target.checked })} /> Visible sur l'accueil</label>
      </form>
    </Modal>
  )
}

export default function Highlights() {
  useDocumentTitle("Sections de l'accueil")
  const toast = useToast()
  const { data, loading, reload } = useApi<Highlight[]>('/admin/highlights')
  const [editing, setEditing] = useState<Highlight | 'new' | null>(null)

  const move = async (i: number, dir: -1 | 1) => {
    if (!data) return
    const a = data[i]
    const b = data[i + dir]
    if (!b) return
    await api.put(`/admin/highlights/${a.id}`, { position: b.position === a.position ? a.position + dir : b.position })
    await api.put(`/admin/highlights/${b.id}`, { position: a.position })
    reload()
  }

  return (
    <>
      <div className="page-title">
        <div>
          <h1>Sections de l'accueil</h1>
          <div className="muted">Chaque section montre une image et son texte sur l'accueil, en alternance à gauche et à droite.</div>
        </div>
        <span className="spacer" />
        <button className="btn" onClick={() => setEditing('new')}>+ Nouvelle section</button>
      </div>
      {loading && !data && <Spinner />}
      {data && !data.length && <Empty>Ajoutez une première section avec une image et un texte.</Empty>}
      <div className="stack">
        {data?.map((h, i) => (
          <article key={h.id} className="card card-body hl-row" style={{ opacity: h.visible ? 1 : 0.6 }}>
            <div className="hl-thumb">{h.image_url ? <img src={h.image_url} alt="" /> : null}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="muted small">{String(i + 1).padStart(2, '0')} · image à {i % 2 ? 'droite' : 'gauche'}{h.eyebrow ? ` · ${h.eyebrow}` : ''}</div>
              <h3 style={{ margin: '2px 0 4px' }}>{h.title}</h3>
              <p className="muted small hl-excerpt">{h.body}</p>
              {!h.visible && <span className="badge badge-off">Masquée</span>}
            </div>
            <div className="row" style={{ flex: 'none', alignSelf: 'center' }}>
              <button className="icon-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Monter">↑</button>
              <button className="icon-btn" disabled={i === data.length - 1} onClick={() => move(i, 1)} aria-label="Descendre">↓</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditing(h)}>Modifier</button>
              <button className="btn btn-danger btn-sm" onClick={async () => {
                if (!confirm(`Supprimer la section « ${h.title} » ?`)) return
                await api.del(`/admin/highlights/${h.id}`)
                toast('Section supprimée.')
                reload()
              }}>Supprimer</button>
            </div>
          </article>
        ))}
      </div>
      {editing && <HighlightModal item={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)}
        onSaved={() => { setEditing(null); toast('Section enregistrée.'); reload() }} />}
    </>
  )
}
