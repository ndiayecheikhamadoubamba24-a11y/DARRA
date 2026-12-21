import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import PostCard from '../../components/PostCard'
import { Empty, ErrorBox, Field, fieldError, Pager, Spinner, useToast } from '../../components/ui'
import { api } from '../../lib/api'
import { fmtDateTime, fromLocalInput, toLocalInput } from '../../lib/format'
import type { Paginated, Post } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

const pubState = (p: Post) =>
  !p.published_at ? <span className="badge badge-off">Brouillon</span>
    : new Date(p.published_at) > new Date() ? <span className="badge badge-gold">Programmé {fmtDateTime(p.published_at)}</span>
      : <span className="badge badge-ok">En ligne</span>

export function PostList() {
  useDocumentTitle('Publications')
  const [page, setPage] = useState(1)
  const [type, setType] = useState('')
  const { data, loading } = useApi<Paginated<Post>>(`/admin/posts?page=${page}&type=${type}`)
  return (
    <>
      <div className="page-title">
        <h1>Actualités & activités</h1>
        <span className="spacer" />
        <Link to="/admin/publications/nouvelle" className="btn">+ Nouvelle publication</Link>
      </div>
      <div className="tabs" style={{ marginBottom: 16 }}>
        {[['', 'Tout'], ['actualite', 'Actualités'], ['activite', 'Activités']].map(([k, l]) => (
          <button key={k} className={type === k ? 'on' : ''} onClick={() => { setType(k); setPage(1) }}>{l}</button>
        ))}
      </div>
      {loading && !data && <Spinner />}
      {data && !data.data.length && <Empty>Aucune publication. Cliquez sur « Nouvelle publication » pour commencer.</Empty>}
      {data && data.data.length > 0 && (
        <div className="card table-wrap">
          <table className="table responsive">
            <thead><tr><th>Titre</th><th>Type</th><th>État</th><th>Date de l'activité</th><th /></tr></thead>
            <tbody>
              {data.data.map((p) => (
                <tr key={p.id}>
                  <td data-label="Titre"><Link to={`/admin/publications/${p.id}`}><strong>{p.title}</strong></Link></td>
                  <td data-label="Type">{p.type === 'activite' ? 'Activité' : 'Actualité'}</td>
                  <td data-label="État">{pubState(p)}</td>
                  <td data-label="Date">{p.event_date ? fmtDateTime(p.event_date) : '—'}</td>
                  <td style={{ textAlign: 'right' }}><Link to={`/admin/publications/${p.id}`} className="btn btn-ghost btn-sm">Modifier</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pager page={data.current_page} last={data.last_page} onChange={setPage} />}
    </>
  )
}

export function PostEdit() {
  const { id } = useParams()
  const isNew = !id
  const { data: post, loading } = useApi<Post>(isNew ? null : `/admin/posts/${id}`)
  if (!isNew && loading) return <Spinner />
  return <PostForm key={post?.id ?? 'new'} post={post} />
}

function PostForm({ post }: { post: Post | null }) {
  useDocumentTitle(post ? 'Modifier la publication' : 'Nouvelle publication')
  const nav = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState({
    type: post?.type ?? 'actualite',
    title: post?.title ?? '',
    excerpt: post?.excerpt ?? '',
    body: post?.body ?? '',
    event_date: toLocalInput(post?.event_date),
    location: post?.location ?? '',
    published_at: toLocalInput(post?.published_at),
  })
  const [publishMode, setPublishMode] = useState<'now' | 'draft' | 'later'>(
    !post ? 'now' : !post.published_at ? 'draft' : new Date(post.published_at) > new Date() ? 'later' : 'now',
  )
  const [cover, setCover] = useState<File | null>(null)
  const [coverPreview, setCoverPreview] = useState<string | null>(post?.cover_url ?? null)
  const [removeCover, setRemoveCover] = useState(false)
  const [preview, setPreview] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })

  const publishedAt = () =>
    publishMode === 'draft' ? '' : publishMode === 'later' ? fromLocalInput(form.published_at)
      : post?.published_at && new Date(post.published_at) <= new Date() ? post.published_at : new Date().toISOString()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const fd = new FormData()
    fd.append('type', form.type)
    fd.append('title', form.title)
    fd.append('excerpt', form.excerpt)
    fd.append('body', form.body)
    fd.append('event_date', form.type === 'activite' ? fromLocalInput(form.event_date) : '')
    fd.append('location', form.type === 'activite' ? form.location : '')
    fd.append('published_at', publishedAt())
    if (cover) fd.append('cover', cover)
    if (removeCover) fd.append('remove_cover', '1')
    try {
      if (post) await api.put(`/admin/posts/${post.id}`, fd)
      else await api.post('/admin/posts', fd)
      toast(publishMode === 'draft' ? 'Brouillon enregistré.' : publishMode === 'later' ? 'Publication programmée.' : 'Publication en ligne.')
      nav('/admin/publications')
    } catch (err) {
      setError(err)
      setBusy(false)
      window.scrollTo(0, 0)
    }
  }

  const remove = async () => {
    if (!post || !confirm('Supprimer définitivement cette publication ?')) return
    await api.del(`/admin/posts/${post.id}`)
    toast('Publication supprimée.')
    nav('/admin/publications')
  }

  const previewPost: Post = {
    id: 0, slug: '', cover_url: removeCover ? null : coverPreview, author: null,
    type: form.type as Post['type'], title: form.title || 'Titre', excerpt: form.excerpt, body: form.body,
    event_date: form.type === 'activite' && form.event_date ? fromLocalInput(form.event_date) : null,
    location: form.type === 'activite' ? form.location : null, published_at: publishedAt() || new Date().toISOString(),
  }

  return (
    <>
      <Link to="/admin/publications" className="small">← Publications</Link>
      <div className="page-title" style={{ marginTop: 8 }}>
        <h1>{post ? 'Modifier la publication' : 'Nouvelle publication'}</h1>
        <span className="spacer" />
        <button type="button" className="btn btn-ghost" onClick={() => setPreview((p) => !p)}>{preview ? 'Retour au formulaire' : 'Prévisualiser'}</button>
      </div>

      {preview ? (
        <div className="stack">
          <div className="alert alert-info">Aperçu de la carte telle qu'elle apparaîtra sur le site.</div>
          <div style={{ maxWidth: 380 }}><PostCard post={previewPost} /></div>
          <div className="card card-body prose">
            <h2>{previewPost.title}</h2>
            {previewPost.excerpt && <p className="lead">{previewPost.excerpt}</p>}
            {previewPost.body?.split(/\n{2,}/).map((p, i) => <p key={i} className="pre">{p}</p>)}
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="card card-body stack">
          <ErrorBox error={error} />
          <div className="tabs">
            <button type="button" className={form.type === 'actualite' ? 'on' : ''} onClick={() => setForm({ ...form, type: 'actualite' })}>Actualité</button>
            <button type="button" className={form.type === 'activite' ? 'on' : ''} onClick={() => setForm({ ...form, type: 'activite' })}>Activité (avec date et lieu)</button>
          </div>
          <Field label="Titre" error={fieldError(error, 'title')}>
            <input className="input" value={form.title} onChange={set('title')} required maxLength={200} />
          </Field>
          {form.type === 'activite' && (
            <div className="grid-2">
              <Field label="Date et heure de l'activité" error={fieldError(error, 'event_date')}>
                <input className="input" type="datetime-local" value={form.event_date} onChange={set('event_date')} />
              </Field>
              <Field label="Lieu" error={fieldError(error, 'location')}>
                <input className="input" value={form.location} onChange={set('location')} />
              </Field>
            </div>
          )}
          <Field label="Résumé" hint="une ou deux phrases" error={fieldError(error, 'excerpt')}>
            <input className="input" value={form.excerpt} onChange={set('excerpt')} maxLength={500} />
          </Field>
          <Field label="Texte" hint="laissez une ligne vide entre les paragraphes" error={fieldError(error, 'body')}>
            <textarea className="input" rows={10} value={form.body} onChange={set('body')} />
          </Field>
          <Field label="Image de couverture" hint="facultative" error={fieldError(error, 'cover')}>
            <input className="input" type="file" accept="image/*" onChange={(e) => {
              const f = e.target.files?.[0] ?? null
              setCover(f)
              setRemoveCover(false)
              setCoverPreview(f ? URL.createObjectURL(f) : post?.cover_url ?? null)
            }} />
          </Field>
          {coverPreview && !removeCover && (
            <div className="row">
              <img src={coverPreview} alt="" style={{ width: 160, borderRadius: 8 }} />
              {post?.cover_url && !cover && <button type="button" className="btn btn-danger btn-sm" onClick={() => setRemoveCover(true)}>Retirer l'image</button>}
            </div>
          )}
          <fieldset className="card card-body" style={{ boxShadow: 'none' }}>
            <legend style={{ fontWeight: 700, padding: '0 6px' }}>Publication</legend>
            <label className="checkbox"><input type="radio" name="pm" checked={publishMode === 'now'} onChange={() => setPublishMode('now')} /> Publier maintenant</label>
            <label className="checkbox"><input type="radio" name="pm" checked={publishMode === 'later'} onChange={() => setPublishMode('later')} /> Programmer à une date</label>
            {publishMode === 'later' && (
              <input className="input" type="datetime-local" value={form.published_at} onChange={set('published_at')} required style={{ maxWidth: 280 }} />
            )}
            <label className="checkbox"><input type="radio" name="pm" checked={publishMode === 'draft'} onChange={() => setPublishMode('draft')} /> Garder en brouillon (invisible)</label>
          </fieldset>
          <div className="row">
            <button className="btn btn-lg" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
            <span className="spacer" />
            {post && <button type="button" className="btn btn-danger" onClick={remove}>Supprimer</button>}
          </div>
        </form>
      )}
    </>
  )
}
