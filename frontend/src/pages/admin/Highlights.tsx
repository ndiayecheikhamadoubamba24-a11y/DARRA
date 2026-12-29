import { useState, type FormEvent } from 'react'
import SpanishFields, { appendSpanish, type Spanish } from '../../components/SpanishFields'
import { Empty, ErrorBox, Field, fieldError, Modal, Spinner, useToast } from '../../components/ui'
import { api } from '../../lib/api'
import type { Highlight } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

const LINKS = [
  ['', 'Aucun bouton'],
  ['/activites', 'Événements'],
  ['/nos-activites', 'Nos activités'],
  ['/activites?type=actualite', 'Actualités'],
  ['/photos', 'Photos'],
  ['/videos', 'Vidéos'],
  ['/qui-sommes-nous', 'Qui sommes-nous'],
  ['/contact', 'Contact'],
] as const

type Placement = 'section' | 'activity'

const ICONS = [['coran', 'Coran'], ['causerie', 'Causerie'], ['social', 'Entraide'], ['jeunesse', 'Jeunesse']] as const

const TEXTS = {
  section: {
    title: "Sections de l'accueil",
    intro: "Chaque section montre une image et son texte sur l'accueil, en alternance à gauche et à droite. Une nouvelle section se place en premier ; les flèches changent l'ordre.",
    empty: 'Ajoutez une première section avec une image et un texte.', add: '+ Nouvelle section', create: 'Nouvelle section', edit: 'Modifier la section', saved: 'Section enregistrée.', deleted: 'Section supprimée.',
  },
  activity: {
    title: 'Nos activités',
    intro: "Les cartes « Nos activités » de l'accueil, le menu et la page du même nom. Sans photo, un dessin en 3D est affiché. Une nouvelle activité se place en premier ; les flèches changent l'ordre.",
    empty: 'Ajoutez une première activité.', add: '+ Nouvelle activité', create: 'Nouvelle activité', edit: "Modifier l'activité", saved: 'Activité enregistrée.', deleted: 'Activité supprimée.',
  },
} as const

function HighlightModal({ item, placement, onClose, onSaved }: { item?: Highlight; placement: Placement; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    eyebrow: item?.eyebrow ?? '', title: item?.title ?? '', body: item?.body ?? '',
    link_label: item?.link_label ?? '', link_url: item?.link_url ?? '', icon: item?.icon ?? 'coran', visible: item?.visible ?? true,
  })
  const [es, setEs] = useState<Spanish>(item?.es ?? {})
  const [image, setImage] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(item?.image_url ?? null)
  const [removeImage, setRemoveImage] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const isActivity = placement === 'activity'
  const t = TEXTS[placement]
  const set = (k: Exclude<keyof typeof form, 'icon' | 'visible'>) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })
  const customLink = !!form.link_url && !LINKS.some(([v]) => v === form.link_url)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const fd = new FormData()
    fd.append('placement', placement)
    if (isActivity) fd.append('icon', form.icon)
    if (removeImage && !image) fd.append('remove_image', '1')
    fd.append('eyebrow', form.eyebrow)
    fd.append('title', form.title)
    fd.append('body', form.body)
    fd.append('link_url', form.link_url)
    fd.append('link_label', form.link_url ? form.link_label : '')
    fd.append('visible', form.visible ? '1' : '0')
    appendSpanish(fd, es)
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
    <Modal title={item ? t.edit : t.create} onClose={onClose}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Annuler</button><button form="hl-form" className="btn" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button></>}>
      <form id="hl-form" onSubmit={submit} className="stack">
        <ErrorBox error={error} />
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div className="image-slot" style={{ width: 120, aspectRatio: '4 / 5', flex: 'none' }}>
            {preview ? <img src={preview} alt="" /> : isActivity ? <img src={`/3d/${form.icon}.webp`} alt="" style={{ objectFit: 'contain' }} /> : <span className="muted small">Image</span>}
          </div>
          <Field label="Image" hint={isActivity ? 'facultative : elle remplace le dessin 3D' : item ? 'laisser vide pour garder la même' : 'photo en hauteur de préférence'} error={fieldError(error, 'image')}>
            <input className="input" type="file" accept="image/*" required={!item && !isActivity} onChange={(e) => {
              const f = e.target.files?.[0] ?? null
              setImage(f)
              setPreview(f ? URL.createObjectURL(f) : item?.image_url ?? null)
            }} />
          </Field>
        </div>
        {isActivity && (
          <div className="grid-2">
            <Field label="Icône et dessin 3D">
              <select className="input" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value as typeof form.icon })}>
                {ICONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Field>
            {item?.image_url && !image && (
              <label className="checkbox"><input type="checkbox" checked={removeImage} onChange={(e) => { setRemoveImage(e.target.checked); setPreview(e.target.checked ? null : item.image_url) }} /> Retirer la photo</label>
            )}
          </div>
        )}
        <Field label={isActivity ? 'Phrase courte' : 'Petit titre'} hint={isActivity ? 'ex. : Solidarité et entraide' : 'au-dessus du titre, ex. : Nos valeurs'}>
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
        <SpanishFields value={es} onChange={setEs} error={error} fields={[
          { key: 'eyebrow', label: isActivity ? 'Phrase courte' : 'Petit titre', max: 80 }, { key: 'title', label: 'Titre', max: 160 },
          { key: 'body', label: 'Texte', rows: 5 }, ...(form.link_url ? [{ key: 'link_label', label: 'Texte du bouton', max: 60 }] : []),
        ]} />
        <label className="checkbox"><input type="checkbox" checked={form.visible} onChange={(e) => setForm({ ...form, visible: e.target.checked })} /> Visible sur l'accueil</label>
      </form>
    </Modal>
  )
}

export default function Highlights({ placement }: { placement: Placement }) {
  const t = TEXTS[placement]
  useDocumentTitle(t.title)
  const toast = useToast()
  const { data, loading, reload } = useApi<Highlight[]>(`/admin/highlights?placement=${placement}`)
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
          <h1>{t.title}</h1>
          <div className="muted">{t.intro}</div>
        </div>
        <span className="spacer" />
        <button className="btn" onClick={() => setEditing('new')}>{t.add}</button>
      </div>
      {loading && !data && <Spinner />}
      {data && !data.length && <Empty>{t.empty}</Empty>}
      <div className="stack">
        {data?.map((h, i) => (
          <article key={h.id} className="card card-body hl-row" style={{ opacity: h.visible ? 1 : 0.6 }}>
            <div className="hl-thumb">{h.image_url ? <img src={h.image_url} alt="" /> : h.icon ? <img src={`/3d/${h.icon}.webp`} alt="" style={{ objectFit: 'contain' }} /> : null}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="muted small">{String(i + 1).padStart(2, '0')} {placement === 'section' && ` · image à ${i % 2 ? 'droite' : 'gauche'}`}{h.eyebrow ? ` · ${h.eyebrow}` : ''}</div>
              <h3 style={{ margin: '2px 0 4px' }}>{h.title}</h3>
              <p className="muted small hl-excerpt">{h.body}</p>
              {!h.visible && <span className="badge badge-off">Masquée</span>}
            </div>
            <div className="row" style={{ flex: 'none', alignSelf: 'center' }}>
              <button className="icon-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Monter">↑</button>
              <button className="icon-btn" disabled={i === data.length - 1} onClick={() => move(i, 1)} aria-label="Descendre">↓</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditing(h)}>Modifier</button>
              <button className="btn btn-danger btn-sm" onClick={async () => {
                if (!confirm(`Supprimer « ${h.title} » ?`)) return
                await api.del(`/admin/highlights/${h.id}`)
                toast(t.deleted)
                reload()
              }}>Supprimer</button>
            </div>
          </article>
        ))}
      </div>
      {editing && <HighlightModal placement={placement} item={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)}
        onSaved={() => { setEditing(null); toast(t.saved); reload() }} />}
    </>
  )
}
