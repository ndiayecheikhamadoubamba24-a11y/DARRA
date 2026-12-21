import { useState } from 'react'
import AuditList from '../../components/AuditList'
import { Pager, Spinner } from '../../components/ui'
import type { AuditEntry, Paginated } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

export default function Audit() {
  useDocumentTitle("Journal d'audit")
  const [page, setPage] = useState(1)
  const [type, setType] = useState('')
  const { data, loading } = useApi<Paginated<AuditEntry>>(`/admin/audit?page=${page}&subject_type=${type}`)
  return (
    <>
      <div className="page-title">
        <div>
          <h1>Journal d'audit</h1>
          <div className="muted">Toutes les actions importantes, avec la date et l'auteur. Rien ne s'efface en cachette.</div>
        </div>
      </div>
      <div className="tabs" style={{ marginBottom: 16 }}>
        {[['', 'Tout'], ['Contribution', 'Paiements'], ['Member', 'Membres'], ['User', 'Comptes'], ['Post', 'Publications']].map(([k, l]) => (
          <button key={k} className={type === k ? 'on' : ''} onClick={() => { setType(k); setPage(1) }}>{l}</button>
        ))}
      </div>
      {loading && !data && <Spinner />}
      {data && <div className="card card-body"><AuditList entries={data.data} /></div>}
      {data && <Pager page={data.current_page} last={data.last_page} onChange={setPage} />}
    </>
  )
}
