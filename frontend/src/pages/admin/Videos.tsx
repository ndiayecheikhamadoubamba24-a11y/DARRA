import { useState, type FormEvent } from 'react'
import SpanishFields, { appendSpanish, type Spanish } from '../../components/SpanishFields'
import { Empty, ErrorBox, Field, fieldError, Modal, Spinner, useToast } from '../../components/ui'
import VideoCard from '../../components/VideoCard'
import { api } from '../../lib/api'
import type { Video } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

function VideoModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [mode, setMode] = useState<'youtube' | 'file'>('youtube')
  const [form, setForm] = useState({ title: '', description: '', youtube_url: '', published: true })
  const [es, setEs] = useState<Spanish>({})
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const fd = new FormData()
    fd.append('title', form.title)
    fd.append('description', form.description)
    appendSpanish(fd, es)
    if (mode === 'youtube') fd.append('youtube_url', form.youtube_url)
    if (mode === 'file' && file) fd.append('file', file)
    if (form.published) fd.append('published_at', new Date().toISOString())
    try {
      await api.post('/admin/videos', fd)
      onSaved()
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }
  return (
    <Modal title="Ajouter une vidéo" onClose={onClose}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Annuler</button><button form="video-form" className="btn" disabled={busy}>{busy ? 'Envoi…' : 'Ajouter'}</button></>}>
      <form id="video-form" onSubmit={submit} className="stack">
        <ErrorBox error={error} />
        <div className="tabs">
          <button type="button" className={mode === 'youtube' ? 'on' : ''} onClick={() => setMode('youtube')}>Lien YouTube</button>
          <button type="button" className={mode === 'file' ? 'on' : ''} onClick={() => setMode('file')}>Fichier vidéo</button>
        </div>
        <Field label="Titre" error={fieldError(error, 'title')}>
          <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        </Field>
        {mode === 'youtube' ? (
          <Field label="Lien YouTube" hint="copiez l'adresse de la vidéo" error={fieldError(error, 'youtube_url')}>
            <input className="input" value={form.youtube_url} onChange={(e) => setForm({ ...form, youtube_url: e.target.value })} placeholder="https://www.youtube.com/watch?v=…" />
          </Field>
        ) : (
          <Field label="Fichier" hint="MP4, WebM ou MOV, 200 Mo maximum" error={fieldError(error, 'file')}>
            <input className="input" type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </Field>
        )}
        <Field label="Description" hint="facultative">
          <textarea className="input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </Field>
        <SpanishFields value={es} onChange={setEs} error={error} fields={[{ key: 'title', label: 'Titre', max: 200 }, { key: 'description', label: 'Description', rows: 3, max: 2000 }]} />
        <label className="checkbox"><input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} /> Visible sur le site</label>
      </form>
    </Modal>
  )
}

export default function Videos() {
  useDocumentTitle('Vidéos')
  const toast = useToast()
  const { data, loading, reload } = useApi<Video[]>('/admin/videos')
  const [adding, setAdding] = useState(false)
  return (
    <>
      <div className="page-title">
        <h1>Vidéos</h1>
        <span className="spacer" />
        <button className="btn" onClick={() => setAdding(true)}>+ Ajouter une vidéo</button>
      </div>
      {loading && <Spinner />}
      {data && !data.length && <Empty>Aucune vidéo pour le moment.</Empty>}
      <div className="grid-2">
        {data?.map((v) => (
          <div key={v.id}>
            <VideoCard video={v} />
            <div className="row" style={{ marginTop: 8 }}>
              {!v.published_at && <span className="badge badge-off">Masquée</span>}
              <button className="btn btn-ghost btn-sm" onClick={async () => {
                await api.put(`/admin/videos/${v.id}`, { published_at: v.published_at ? null : new Date().toISOString() })
                reload()
              }}>{v.published_at ? 'Masquer' : 'Publier'}</button>
              <button className="btn btn-danger btn-sm" onClick={async () => {
                if (!confirm('Supprimer cette vidéo ?')) return
                await api.del(`/admin/videos/${v.id}`)
                toast('Vidéo supprimée.')
                reload()
              }}>Supprimer</button>
            </div>
          </div>
        ))}
      </div>
      {adding && <VideoModal onClose={() => setAdding(false)} onSaved={() => { setAdding(false); toast('Vidéo ajoutée.'); reload() }} />}
    </>
  )
}
