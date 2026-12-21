import { Empty, Spinner } from '../../components/ui'
import { api } from '../../lib/api'
import { fmtDateTime } from '../../lib/format'
import type { Paginated } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

interface Msg { id: number; name: string; email: string | null; phone: string | null; message: string; read_at: string | null; created_at: string }

export default function Messages() {
  useDocumentTitle('Messages')
  const { data, loading, reload } = useApi<Paginated<Msg>>('/admin/messages')
  return (
    <>
      <div className="page-title"><h1>Messages reçus</h1></div>
      {loading && !data && <Spinner />}
      {data && !data.data.length && <Empty>Aucun message reçu via le formulaire de contact.</Empty>}
      <div className="stack">
        {data?.data.map((m) => (
          <article key={m.id} className="card card-body" style={{ borderLeft: m.read_at ? undefined : '4px solid var(--gold-500)' }}>
            <div className="row">
              <strong>{m.name}</strong>
              {!m.read_at && <span className="badge badge-gold">Nouveau</span>}
              <span className="spacer" />
              <span className="muted small">{fmtDateTime(m.created_at)}</span>
            </div>
            <div className="small" style={{ margin: '4px 0 10px' }}>
              {m.email && <a href={`mailto:${m.email}`}>{m.email}</a>}
              {m.email && m.phone && ' · '}
              {m.phone && <a href={`tel:${m.phone.replace(/\s/g, '')}`}>{m.phone}</a>}
            </div>
            <p className="pre" style={{ marginBottom: 12 }}>{m.message}</p>
            <div className="row">
              <button className="btn btn-ghost btn-sm" onClick={() => api.post(`/admin/messages/${m.id}/read`).then(reload)}>{m.read_at ? 'Marquer non lu' : 'Marquer comme lu'}</button>
              <button className="btn btn-danger btn-sm" onClick={() => confirm('Supprimer ce message ?') && api.del(`/admin/messages/${m.id}`).then(reload)}>Supprimer</button>
            </div>
          </article>
        ))}
      </div>
    </>
  )
}
