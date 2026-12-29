import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import PostCard from '../../components/PostCard'
import SpanishFields, { appendSpanish, type Spanish } from '../../components/SpanishFields'
import { Empty, ErrorBox, Field, fieldError, Pager, Spinner, useToast } from '../../components/ui'
import { api } from '../../lib/api'
import { fmtDateTime, fromLocalInput, toLocalInput } from '../../lib/format'
import type { Paginated, Post, Video } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

const pubState = (p: Post) =>
  !p.published_at ? <span className="badge badge-off">Brouillon</span>
    : new Date(p.published_at) > new Date() ? <span className="badge badge-gold">Programmé {fmtDateTime(p.published_at)}</span>
      : <span className="badge badge-ok">En ligne</span>

type Kind = Post['type']

const TEXTS = {
  actualite: {
    base: '/admin/publications', title: 'Actualités', intro: 'Les nouvelles et les annonces du Daara.', add: '+ Nouvelle actualité',
    create: 'Nouvelle actualité', edit: "Modifier l'actualité", back: '← Actualités', empty: 'Aucune actualité. Cliquez sur « Nouvelle actualité » pour commencer.',
    remove: 'Supprimer définitivement cette actualité ?', removed: 'Actualité supprimée.', online: 'Actualité en ligne.',
  },
  activite: {
    base: '/admin/evenements', title: 'Événements', intro: "Le prochain événement s'affiche tout seul en haut de l'accueil. Une fois la date passée, il va dans « Passés ».", add: '+ Nouvel événement',
    create: 'Nouvel événement', edit: "Modifier l'événement", back: '← Événements', empty: 'Aucun événement. Cliquez sur « Nouvel événement » pour annoncer le premier.',
    remove: 'Supprimer définitivement cet événement ?', removed: 'Événement supprimé.', online: 'Événement en ligne.',
  },
} as const

const eventState = (p: Post) => {
  if (!p.event_date) return null
  const midnight = new Date()
  midnight.setHours(0, 0, 0, 0)
  return new Date(p.event_date) >= midnight ? <span className="badge badge-gold">À venir</span> : <span className="badge badge-off">Passé</span>
}

export function PostList({ kind }: { kind: Kind }) {
  const t = TEXTS[kind]
  const isEvent = kind === 'activite'
  useDocumentTitle(t.title)
  const [page, setPage] = useState(1)
  const { data, loading, error } = useApi<Paginated<Post>>(`/admin/posts?page=${page}&type=${kind}`)
  return (
    <>
      <div className="page-title">
        <div><h1>{t.title}</h1><div className="muted">{t.intro}</div></div>
        <span className="spacer" />
        <Link to={`${t.base}/${isEvent ? 'nouveau' : 'nouvelle'}`} className="btn">{t.add}</Link>
      </div>
      <ErrorBox error={error} />
      {loading && !data && <Spinner />}
      {data && !data.data.length && <Empty>{t.empty}</Empty>}
      {data && data.data.length > 0 && (
        <div className="card table-wrap">
          <table className="table responsive">
            <thead><tr><th>Titre</th>{isEvent && <><th>Date</th><th>Lieu</th></>}<th>État</th><th /></tr></thead>
            <tbody>
              {data.data.map((p) => (
                <tr key={p.id}>
                  <td data-label="Titre"><Link to={`${t.base}/${p.id}`}><strong>{p.title}</strong></Link></td>
                  {isEvent && <>
                    <td data-label="Date">{p.event_date ? fmtDateTime(p.event_date) : '—'}</td>
                    <td data-label="Lieu">{p.location || '—'}</td>
                  </>}
                  <td data-label="État">{pubState(p)} {eventState(p)}</td>
                  <td style={{ textAlign: 'right' }}><Link to={`${t.base}/${p.id}`} className="btn btn-ghost btn-sm">Modifier</Link></td>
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

export function PostEdit({ kind }: { kind: Kind }) {
  const { id } = useParams()
  const isNew = !id
  const { data: post, loading, error } = useApi<Post>(isNew ? null : `/admin/posts/${id}`)
  if (!isNew && loading) return <Spinner />
  if (error) return <ErrorBox error={error} />
  return <PostForm key={post?.id ?? `new-${kind}`} post={post} kind={post?.type ?? kind} />
}

function PostForm({ post, kind }: { post: Post | null; kind: Kind }) {
  const t = TEXTS[kind]
  const isEvent = kind === 'activite'
  useDocumentTitle(post ? t.edit : t.create)
  const nav = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState({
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
  const [es, setEs] = useState<Spanish>(post?.es ?? {})
  const [cover, setCover] = useState<File | null>(null)
  const [coverPreview, setCoverPreview] = useState<string | null>(post?.cover_url ?? null)
  const [removeCover, setRemoveCover] = useState(false)
  const [newPhotos, setNewPhotos] = useState<File[]>([])
  const [removedPhotoIds, setRemovedPhotoIds] = useState<number[]>([])
  const [videoIds, setVideoIds] = useState<number[]>(post?.videos?.map((v) => v.id) ?? [])
  const { data: library } = useApi<Video[]>('/admin/videos')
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
    fd.append('type', kind)
    fd.append('title', form.title)
    fd.append('excerpt', form.excerpt)
    fd.append('body', form.body)
    fd.append('event_date', isEvent ? fromLocalInput(form.event_date) : '')
    fd.append('location', isEvent ? form.location : '')
    fd.append('published_at', publishedAt())
    appendSpanish(fd, es)
    if (cover) fd.append('cover', cover)
    if (removeCover) fd.append('remove_cover', '1')
    newPhotos.forEach((f) => fd.append('photos[]', f))
    removedPhotoIds.forEach((id) => fd.append('remove_photo_ids[]', String(id)))
    fd.append('video_ids_sent', '1')
    videoIds.forEach((id) => fd.append('video_ids[]', String(id)))
    try {
      if (post) await api.put(`/admin/posts/${post.id}`, fd)
      else await api.post('/admin/posts', fd)
      toast(publishMode === 'draft' ? 'Brouillon enregistré.' : publishMode === 'later' ? 'Publication programmée.' : t.online)
      nav(t.base)
    } catch (err) {
      setError(err)
      setBusy(false)
      window.scrollTo(0, 0)
    }
  }

  const remove = async () => {
    if (!post || !confirm(t.remove)) return
    await api.del(`/admin/posts/${post.id}`)
    toast(t.removed)
    nav(t.base)
  }

  const previewPost: Post = {
    id: 0, slug: '', cover_url: removeCover ? null : coverPreview, author: null,
    type: kind, title: form.title || 'Titre', excerpt: form.excerpt, body: form.body,
    event_date: isEvent && form.event_date ? fromLocalInput(form.event_date) : null,
    location: isEvent ? form.location : null, published_at: publishedAt() || new Date().toISOString(),
    photos: [
      ...(post?.photos ?? []).filter((p) => !removedPhotoIds.includes(p.id)),
      ...newPhotos.map((f, i) => ({ id: -i - 1, url: URL.createObjectURL(f), caption: null })),
    ],
    videos: (library ?? []).filter((v) => videoIds.includes(v.id)),
  }

  return (
    <>
      <Link to={t.base} className="small">{t.back}</Link>
      <div className="page-title" style={{ marginTop: 8 }}>
        <h1>{post ? t.edit : t.create}</h1>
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
          <Field label="Titre" error={fieldError(error, 'title')}>
            <input className="input" value={form.title} onChange={set('title')} required maxLength={200} />
          </Field>
          {isEvent && (
            <div className="grid-2">
              <Field label="Date et heure" error={fieldError(error, 'event_date')}>
                <input className="input" type="datetime-local" value={form.event_date} onChange={set('event_date')} required />
              </Field>
              <Field label="Lieu" error={fieldError(error, 'location')}>
                <input className="input" value={form.location} onChange={set('location')} maxLength={200} placeholder="Ex. : Santa Cruz de Tenerife" />
              </Field>
            </div>
          )}
          <Field label="Résumé" hint="une ou deux phrases" error={fieldError(error, 'excerpt')}>
            <input className="input" value={form.excerpt} onChange={set('excerpt')} maxLength={500} />
          </Field>
          <Field label="Texte" hint="laissez une ligne vide entre les paragraphes" error={fieldError(error, 'body')}>
            <textarea className="input" rows={10} value={form.body} onChange={set('body')} />
          </Field>
          <SpanishFields value={es} onChange={setEs} error={error} fields={[
            { key: 'title', label: 'Titre', max: 200 }, ...(isEvent ? [{ key: 'location', label: 'Lieu', max: 200 }] : []),
            { key: 'excerpt', label: 'Résumé', max: 500 }, { key: 'body', label: 'Texte', rows: 8 },
          ]} />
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
          <Field label="Photos" hint="plusieurs images possibles, affichées en galerie sous le texte" error={fieldError(error, 'photos')}>
            <input className="input" type="file" accept="image/*" multiple onChange={(e) => {
              const files = Array.from(e.target.files ?? [])
              setNewPhotos((prev) => [...prev, ...files])
              e.target.value = ''
            }} />
          </Field>
          {(!!post?.photos?.length || newPhotos.length > 0) && (
            <div className="thumbs">
              {post?.photos?.filter((p) => !removedPhotoIds.includes(p.id)).map((p) => (
                <div key={p.id} className="thumb-item">
                  <img src={p.url} alt="" />
                  <button type="button" aria-label="Retirer cette photo" onClick={() => setRemovedPhotoIds((ids) => [...ids, p.id])}>✕</button>
                </div>
              ))}
              {newPhotos.map((f, i) => (
                <div key={`${f.name}-${i}`} className="thumb-item new">
                  <img src={URL.createObjectURL(f)} alt="" />
                  <button type="button" aria-label="Retirer cette photo" onClick={() => setNewPhotos((list) => list.filter((_, j) => j !== i))}>✕</button>
                </div>
              ))}
            </div>
          )}
          <fieldset className="card card-body" style={{ boxShadow: 'none' }}>
            <legend style={{ fontWeight: 700, padding: '0 6px' }}>Vidéos</legend>
            {!library?.length && <p className="muted small" style={{ margin: 0 }}>Aucune vidéo pour l'instant. Ajoutez-en dans la rubrique <Link to="/admin/videos">Vidéos</Link>, puis cochez-les ici.</p>}
            {library?.map((v) => (
              <label key={v.id} className="checkbox">
                <input type="checkbox" checked={videoIds.includes(v.id)}
                  onChange={(e) => setVideoIds((ids) => (e.target.checked ? [...ids, v.id] : ids.filter((x) => x !== v.id)))} />
                {v.title}{!v.published_at && <span className="muted small"> (brouillon, invisible sur le site)</span>}
              </label>
            ))}
          </fieldset>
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
