import { Logo } from '../../lib/settings'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import SpanishFields, { type Spanish } from '../../components/SpanishFields'
import { Empty, ErrorBox, Field, fieldError, Modal, Spinner, useToast } from '../../components/ui'
import { api } from '../../lib/api'
import { fmtDate } from '../../lib/format'
import type { Album, Photo } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

function AlbumModal({ album, onClose, onSaved }: { album?: Album; onClose: () => void; onSaved: (a: Album) => void }) {
  const [form, setForm] = useState({
    title: album?.title ?? '',
    description: album?.description ?? '',
    event_date: album?.event_date ?? '',
    published: album ? !!album.published_at : true,
  })
  const [es, setEs] = useState<Spanish>(album?.es ?? {})
  const [error, setError] = useState<unknown>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const body = {
      title: form.title, description: form.description, es, event_date: form.event_date || null,
      published_at: form.published ? (album?.published_at ?? new Date().toISOString()) : null,
    }
    try {
      onSaved(album ? await api.put<Album>(`/admin/albums/${album.id}`, body) : await api.post<Album>('/admin/albums', body))
    } catch (err) {
      setError(err)
    }
  }
  return (
    <Modal title={album ? "Modifier l'album" : 'Nouvel album'} onClose={onClose}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Annuler</button><button form="album-form" className="btn">Enregistrer</button></>}>
      <form id="album-form" onSubmit={submit} className="stack">
        <ErrorBox error={error} />
        <Field label="Titre de l'événement" error={fieldError(error, 'title')}>
          <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required autoFocus />
        </Field>
        <Field label="Date de l'événement" error={fieldError(error, 'event_date')}>
          <input className="input" type="date" value={form.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} />
        </Field>
        <Field label="Description" hint="facultative">
          <textarea className="input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </Field>
        <SpanishFields value={es} onChange={setEs} error={error} fields={[{ key: 'title', label: 'Titre', max: 200 }, { key: 'description', label: 'Description', rows: 3, max: 2000 }]} />
        <label className="checkbox"><input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} /> Visible sur le site</label>
      </form>
    </Modal>
  )
}

export function AlbumList() {
  useDocumentTitle('Albums photos')
  const nav = useNavigate()
  const { data, loading } = useApi<Album[]>('/admin/albums')
  const [creating, setCreating] = useState(false)
  return (
    <>
      <div className="page-title">
        <h1>Albums photos</h1>
        <span className="spacer" />
        <button className="btn" onClick={() => setCreating(true)}>+ Nouvel album</button>
      </div>
      {loading && <Spinner />}
      {data && !data.length && <Empty>Créez un album pour chaque événement, puis ajoutez-y vos photos.</Empty>}
      <div className="cards">
        {data?.map((a) => (
          <Link key={a.id} to={`/admin/albums/${a.id}`} className="card post-card">
            <div className="thumb">{a.cover ? <img src={a.cover.url} alt="" /> : <div className="ph"><Logo alt="" /></div>}</div>
            <div className="card-body">
              <h3>{a.title}</h3>
              <div className="muted small">{fmtDate(a.event_date)} · {a.photos_count} photo(s)</div>
              {!a.published_at && <span className="badge badge-off" style={{ marginTop: 6 }}>Masqué</span>}
            </div>
          </Link>
        ))}
      </div>
      {creating && <AlbumModal onClose={() => setCreating(false)} onSaved={(a) => nav(`/admin/albums/${a.id}`)} />}
    </>
  )
}

export function AlbumEdit() {
  const { id } = useParams()
  const nav = useNavigate()
  const toast = useToast()
  const { data: album, loading, reload } = useApi<Album>(`/admin/albums/${id}`)
  const [editing, setEditing] = useState(false)
  const [uploading, setUploading] = useState<string | null>(null)
  useDocumentTitle(album?.title ?? 'Album')
  if (loading && !album) return <Spinner />
  if (!album) return null

  const upload = async (files: FileList | null) => {
    if (!files?.length) return
    const list = Array.from(files)
    // Envoi par lots de 5 pour éviter les limites de taille du serveur.
    for (let i = 0; i < list.length; i += 5) {
      setUploading(`Envoi des photos ${i + 1} à ${Math.min(i + 5, list.length)} sur ${list.length}…`)
      const fd = new FormData()
      list.slice(i, i + 5).forEach((f) => fd.append('photos[]', f))
      try {
        await api.post(`/admin/albums/${album.id}/photos`, fd)
      } catch (e) {
        toast((e as Error).message, true)
        break
      }
    }
    setUploading(null)
    reload()
  }

  const caption = async (p: Photo) => {
    const c = prompt('Légende de la photo', p.caption ?? '')
    if (c === null) return
    const spanish = c ? prompt('La même légende en espagnol (facultatif)', c === p.caption ? p.es?.caption ?? '' : '') : ''
    if (spanish === null) return
    await api.put(`/admin/photos/${p.id}`, { caption: c, es: { caption: spanish } })
    reload()
  }

  return (
    <>
      <Link to="/admin/albums" className="small">← Albums</Link>
      <div className="page-title" style={{ marginTop: 8 }}>
        <div>
          <h1>{album.title}</h1>
          <div className="muted">{fmtDate(album.event_date)} · {album.published_at ? 'visible sur le site' : 'masqué'}</div>
        </div>
        <span className="spacer" />
        <button className="btn btn-ghost" onClick={() => setEditing(true)}>Modifier</button>
        <button className="btn btn-danger" onClick={async () => {
          if (!confirm('Supprimer cet album et toutes ses photos ?')) return
          await api.del(`/admin/albums/${album.id}`)
          toast('Album supprimé.')
          nav('/admin/albums')
        }}>Supprimer</button>
      </div>
      <label className="dropzone" style={{ marginBottom: 16 }}>
        <input type="file" accept="image/*" multiple className="visually-hidden" onChange={(e) => { upload(e.target.files); e.target.value = '' }} disabled={!!uploading} />
        <strong>{uploading ?? '📷 Ajouter des photos'}</strong>
        <div className="muted small">Touchez ici pour choisir une ou plusieurs photos (8 Mo maximum chacune)</div>
      </label>
      {!album.photos?.length && <Empty>Pas encore de photos dans cet album.</Empty>}
      <div className="thumbs">
        {album.photos?.map((p) => (
          <div key={p.id} className="thumb-item">
            <img src={p.url} alt={p.caption ?? ''} onClick={() => caption(p)} style={{ cursor: 'pointer' }} title="Cliquer pour ajouter une légende" />
            <button aria-label="Supprimer la photo" onClick={async () => {
              if (!confirm('Supprimer cette photo ?')) return
              await api.del(`/admin/photos/${p.id}`)
              reload()
            }}>✕</button>
          </div>
        ))}
      </div>
      {editing && <AlbumModal album={album} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); reload() }} />}
    </>
  )
}
