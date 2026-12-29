import { useState, type FormEvent } from 'react'
import SpanishFields, { appendSpanish, type Spanish } from '../../components/SpanishFields'
import { Empty, ErrorBox, Field, fieldError, initials, Modal, Spinner, useToast } from '../../components/ui'
import { api } from '../../lib/api'
import type { TeamMember } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

function TeamModal({ member, onClose, onSaved }: { member?: TeamMember; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ name: member?.name ?? '', role_title: member?.role_title ?? '', bio: member?.bio ?? '', visible: member?.visible ?? true })
  const [es, setEs] = useState<Spanish>(member?.es ?? {})
  const [photo, setPhoto] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(member?.photo_url ?? null)
  const [removePhoto, setRemovePhoto] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const fd = new FormData()
    fd.append('name', form.name)
    fd.append('role_title', form.role_title)
    fd.append('bio', form.bio)
    fd.append('visible', form.visible ? '1' : '0')
    appendSpanish(fd, es)
    if (photo) fd.append('photo', photo)
    if (removePhoto) fd.append('remove_photo', '1')
    try {
      if (member) await api.put(`/admin/team/${member.id}`, fd)
      else await api.post('/admin/team', fd)
      onSaved()
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }

  return (
    <Modal title={member ? 'Modifier' : 'Ajouter une personne au bureau'} onClose={onClose}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Annuler</button><button form="team-form" className="btn" disabled={busy}>Enregistrer</button></>}>
      <form id="team-form" onSubmit={submit} className="stack">
        <ErrorBox error={error} />
        <div className="row" style={{ alignItems: 'center' }}>
          <div className="team-photo" style={{ width: 96, height: 96, margin: 0 }}>
            {preview && !removePhoto ? <img src={preview} alt="" /> : <span>{initials(form.name || '?')}</span>}
          </div>
          <div className="stack" style={{ flex: 1 }}>
            <Field label="Photo" hint="facultative" error={fieldError(error, 'photo')}>
              <input className="input" type="file" accept="image/*" onChange={(e) => {
                const f = e.target.files?.[0] ?? null
                setPhoto(f)
                setRemovePhoto(false)
                setPreview(f ? URL.createObjectURL(f) : member?.photo_url ?? null)
              }} />
            </Field>
            {member?.photo_url && !photo && !removePhoto && <button type="button" className="btn btn-danger btn-sm" onClick={() => setRemovePhoto(true)}>Retirer la photo</button>}
          </div>
        </div>
        <Field label="Prénom et nom" error={fieldError(error, 'name')}>
          <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required autoFocus />
        </Field>
        <Field label="Fonction" hint="ex. : Responsable principal, Trésorier, Diwrigne…" error={fieldError(error, 'role_title')}>
          <input className="input" value={form.role_title} onChange={(e) => setForm({ ...form, role_title: e.target.value })} required />
        </Field>
        <Field label="Présentation" hint="facultative, quelques lignes">
          <textarea className="input" rows={4} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
        </Field>
        <SpanishFields value={es} onChange={setEs} error={error} fields={[{ key: 'role_title', label: 'Fonction', max: 120 }, { key: 'bio', label: 'Présentation', rows: 3, max: 2000 }]} />
        <label className="checkbox"><input type="checkbox" checked={form.visible} onChange={(e) => setForm({ ...form, visible: e.target.checked })} /> Visible sur le site</label>
      </form>
    </Modal>
  )
}

export default function Team() {
  useDocumentTitle('Le bureau')
  const toast = useToast()
  const { data, loading, reload } = useApi<TeamMember[]>('/admin/team')
  const [editing, setEditing] = useState<TeamMember | 'new' | null>(null)

  const move = async (t: TeamMember, dir: -1 | 1) => {
    if (!data) return
    const i = data.findIndex((x) => x.id === t.id)
    const other = data[i + dir]
    if (!other) return
    await api.put(`/admin/team/${t.id}`, { position: other.position })
    await api.put(`/admin/team/${other.id}`, { position: t.position })
    reload()
  }

  return (
    <>
      <div className="page-title">
        <div>
          <h1>Le bureau</h1>
          <div className="muted">Les responsables présentés sur la page « Qui sommes-nous ».</div>
        </div>
        <span className="spacer" />
        <button className="btn" onClick={() => setEditing('new')}>+ Ajouter une personne</button>
      </div>
      {loading && !data && <Spinner />}
      {data && !data.length && <Empty>Ajoutez les membres du bureau avec leur photo et leur fonction.</Empty>}
      <div className="team">
        {data?.map((t, i) => (
          <article key={t.id} className="team-card card" style={{ opacity: t.visible ? 1 : 0.6 }}>
            <div className="team-photo">{t.photo_url ? <img src={t.photo_url} alt="" /> : <span>{initials(t.name)}</span>}</div>
            <h3>{t.name}</h3>
            <div className="team-role">{t.role_title}</div>
            {!t.visible && <span className="badge badge-off">Masqué</span>}
            <div className="row" style={{ justifyContent: 'center', marginTop: 10 }}>
              <button className="icon-btn" disabled={i === 0} onClick={() => move(t, -1)} aria-label="Monter">↑</button>
              <button className="icon-btn" disabled={i === data.length - 1} onClick={() => move(t, 1)} aria-label="Descendre">↓</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditing(t)}>Modifier</button>
              <button className="btn btn-danger btn-sm" onClick={async () => {
                if (!confirm(`Retirer ${t.name} du bureau ?`)) return
                await api.del(`/admin/team/${t.id}`)
                toast('Retiré du bureau.')
                reload()
              }}>Retirer</button>
            </div>
          </article>
        ))}
      </div>
      {editing && <TeamModal member={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); toast('Bureau mis à jour.'); reload() }} />}
    </>
  )
}
