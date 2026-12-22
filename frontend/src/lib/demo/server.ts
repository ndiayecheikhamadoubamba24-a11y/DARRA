/*
 * Faux serveur de la version de démonstration : il imite l'API Laravel dans le navigateur.
 * Les modifications restent dans ce navigateur (localStorage), partagées entre les onglets,
 * jusqu'à « Réinitialiser la démo ». Rien n'est envoyé à un serveur.
 */
import { ApiError } from '../api'
import { fmtMoney } from '../format'
import { buildDemoDb, ym, ymd, type DemoDb } from './data'

const KEY = 'dtt_demo_db'
const METHOD_LABEL: Record<string, string> = { especes: 'Espèces', virement: 'Virement', mobile_money: 'Mobile money' }
const ROLES: Record<string, string> = { 'demo-admin': 'admin', 'demo-tresorier': 'tresorier', 'demo-editeur': 'editeur' }

let db: DemoDb = load()

function load(): DemoDb {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const saved = JSON.parse(raw)
      if (saved.version === 3) return saved
    }
  } catch { /* données corrompues : on repart de zéro */ }
  return buildDemoDb()
}
let storageFull = false
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
    storageFull = false
  } catch {
    // Mémoire du navigateur pleine : la démo continue, mais les derniers ajouts ne survivront pas à un rechargement.
    storageFull = true
  }
}
// Les autres onglets voient tout de suite les changements.
window.addEventListener('storage', (e) => {
  if (e.key === KEY && e.newValue) {
    try { db = JSON.parse(e.newValue) } catch { /* ignoré */ }
  }
})
export const resetDemo = () => { db = buildDemoDb(); save() }

const nowIso = () => new Date().toISOString()
const currentPeriod = () => ym(new Date())
const nextId = (arr: { id: number }[]) => arr.reduce((m, x) => Math.max(m, x.id), 0) + 1
const fail = (status: number, message: string, errors: Record<string, string[]> = {}): never => { throw new ApiError(status, message, errors) }
const invalid = (field: string, msg: string): never => fail(422, 'Certaines informations sont à corriger.', { [field]: [msg] })
const published = (p: { published_at: string | null }) => !!p.published_at && new Date(p.published_at) <= new Date()
const slugify = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'publication'
const paginate = <T,>(arr: T[], page: number, per: number) => {
  const last = Math.max(1, Math.ceil(arr.length / per))
  const p = Math.min(Math.max(1, page || 1), last)
  return { data: arr.slice((p - 1) * per, p * per), current_page: p, last_page: last, total: arr.length }
}
const fee = () => Number(db.settings.monthly_fee || 0)
const isPeriod = (p: string | null) => !!p && /^\d{4}-(0[1-9]|1[0-2])$/.test(p)

function currentUser() {
  const t = localStorage.getItem('dtt_token') ?? ''
  const role = ROLES[t]
  return role ? db.users.find((u) => u.role === role && u.active) ?? null : null
}
function requireRole(...roles: string[]) {
  const u = currentUser()
  if (!u) fail(401, 'Session expirée. Veuillez vous reconnecter.')
  if (u!.role !== 'admin' && !roles.includes(u!.role)) fail(403, "Votre rôle ne permet pas d'accéder à cette partie.")
  return u!
}
function audit(action: string, subject_type: string, subject_id: number | null, changes: Record<string, unknown> | null = null) {
  const u = currentUser()
  db.audit.unshift({ id: nextId(db.audit), user: u ? { id: u.id, name: u.name } : null, action, subject_type, subject_id: subject_id as number, changes: changes as any, created_at: nowIso() })
}

// ---------- Corps de requête ----------
type Body = Record<string, any>
function readBody(body: unknown): Body {
  if (body instanceof FormData) {
    const out: Body = {}
    body.forEach((v, k) => {
      const key = k.replace(/\[\]$/, '')
      const val = v instanceof File ? (v.size ? v : null) : v
      if (k.endsWith('[]')) (out[key] ??= []).push(val)
      else out[key] = val
    })
    return out
  }
  return (body as Body) ?? {}
}
/** Images converties (réduites et compressées) pour être gardées avec les données de la démo. */
const converted = new Map<File, string>()
const fileUrl = (f: unknown) => (f instanceof File ? converted.get(f) ?? URL.createObjectURL(f) : null)

async function shrink(file: File, max = 1400): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  // WebP garde la transparence (logo) et reste léger.
  return canvas.toDataURL('image/webp', 0.8)
}

async function convertFiles(b: Body) {
  const files = Object.values(b).flatMap((v) => (Array.isArray(v) ? v : [v])).filter((v): v is File => v instanceof File)
  for (const f of files) {
    if (f.type.startsWith('video/')) {
      invalid('file', "Dans la démonstration, ajoutez les vidéos par un lien YouTube. L'envoi de fichiers vidéo fonctionne dans la vraie plateforme.")
    }
    if (f.type.startsWith('image/') && !converted.has(f)) {
      try { converted.set(f, await shrink(f)) } catch { /* format non lu par le navigateur : lien temporaire */ }
    }
  }
}
const str = (v: unknown) => (v === undefined || v === null ? null : String(v).trim() || null)
const bool = (v: unknown) => v === true || v === '1' || v === 1 || v === 'true'

// ---------- Membres et statuts ----------
const valid = () => db.contributions.filter((c) => !c.cancelled_at)
function annotate(members: any[], period: string) {
  const f = fee()
  return members.map((m) => {
    const mine = valid().filter((c) => c.member_id === m.id)
    const paid = mine.filter((c) => c.period === period).reduce((s, c) => s + Number(c.amount), 0)
    let status = 'en_retard'
    if (!m.active) status = 'inactif'
    else if (m.joined_at.slice(0, 7) > period) status = 'a_jour'
    else if (f > 0 ? paid + 0.001 >= f : paid > 0) status = 'a_jour'
    const last = mine.map((c) => c.paid_at).sort().pop() ?? null
    return { ...m, full_name: `${m.first_name} ${m.last_name}`, status, paid_for_period: paid, total_paid: mine.reduce((s, c) => s + Number(c.amount), 0), last_payment_at: last }
  })
}
const withMember = (c: any) => {
  const m = db.members.find((x) => x.id === c.member_id)
  const u = db.users.find((x) => x.id === c.recorded_by)
  const k = db.users.find((x) => x.id === c.cancelled_by)
  return {
    ...c, method_label: METHOD_LABEL[c.method] ?? c.method,
    member: m && { id: m.id, first_name: m.first_name, last_name: m.last_name, full_name: `${m.first_name} ${m.last_name}` },
    recorder: u && { id: u.id, name: u.name }, canceller: k ? { id: k.id, name: k.name } : null,
  }
}
function memberInput(b: Body, partial: boolean) {
  const out: Body = {}
  for (const k of ['first_name', 'last_name', 'phone', 'address', 'joined_at', 'notes']) if (k in b) out[k] = str(b[k])
  if (!partial || 'first_name' in b) if (!out.first_name) invalid('first_name', 'Le prénom est obligatoire.')
  if (!partial || 'last_name' in b) if (!out.last_name) invalid('last_name', 'Le nom est obligatoire.')
  if (!partial || 'joined_at' in b) if (!out.joined_at) invalid('joined_at', "La date d'inscription est obligatoire.")
  if ('active' in b) out.active = bool(b.active)
  if ('reminders_enabled' in b) out.reminders_enabled = bool(b.reminders_enabled)
  if (b.photo instanceof File) { out.photo_url = fileUrl(b.photo); out.has_photo = true }
  return out
}
function contributionInput(b: Body, partial: boolean) {
  const out: Body = {}
  const need = (k: string) => !partial || k in b
  if (need('amount')) {
    const a = Number(String(b.amount ?? '').replace(',', '.'))
    if (!(a > 0)) invalid('amount', 'Le montant doit être supérieur à 0.')
    out.amount = a.toFixed(2)
  }
  if (need('paid_at')) {
    if (!b.paid_at) invalid('paid_at', 'La date est obligatoire.')
    if (b.paid_at > ymd(new Date())) invalid('paid_at', 'La date de paiement ne peut pas être dans le futur.')
    out.paid_at = b.paid_at
  }
  if (need('period')) { if (!isPeriod(b.period)) invalid('period', 'La période doit être au format AAAA-MM.'); out.period = b.period }
  if (need('method')) { if (!METHOD_LABEL[b.method]) invalid('method', 'Mode de paiement inconnu.'); out.method = b.method }
  if ('note' in b) out.note = str(b.note)
  return out
}

// ---------- Rappels WhatsApp ----------
const periodLabel = (p: string) => { const s = new Date(p + '-15T12:00:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }); return s[0].toUpperCase() + s.slice(1) }
const money = (n: number) => fmtMoney(n, db.settings.currency || 'FCFA')
function normalizePhone(p: string | null) {
  if (!p) return null
  let d = p.replace(/\D/g, '')
  if (!p.trim().startsWith('+')) d = d.startsWith('00') ? d.slice(2) : (db.settings.phone_country_code || '221') + d.replace(/^0+/, '')
  return d.length >= 8 && d.length <= 15 ? d : null
}
function reminderCandidates(period: string) {
  return annotate(db.members.filter((m) => m.active), period).filter((m) => m.status === 'en_retard')
    .sort((a, b) => a.last_name.localeCompare(b.last_name))
    .map((m) => {
      const phone = normalizePhone(m.phone)
      const due = Math.max(0, fee() - m.paid_for_period)
      const message = (db.settings.reminder_template || '').replace(/\{prenom\}/g, m.first_name).replace(/\{nom\}/g, m.last_name)
        .replace(/\{periode\}/g, periodLabel(period)).replace(/\{montant\}/g, due > 0 ? money(due) : 'montant habituel').replace(/\{daara\}/g, db.settings.site_name)
      const sent = db.reminders.filter((r) => r.member_id === m.id && r.period === period && r.status !== 'echec')
      return {
        member: m, phone, can_send: !!phone && m.reminders_enabled, reason: !m.reminders_enabled ? 'refuse' : !phone ? 'sans_numero' : null,
        message,
        // Démo : aucun numéro fictif n'est ciblé, WhatsApp demande de choisir le destinataire.
        link: phone ? `https://wa.me/?text=${encodeURIComponent(message)}` : null,
        reminded_count: sent.length, last_reminded_at: sent[0]?.created_at ?? null,
      }
    })
}

// ---------- Routeur ----------
export async function handle(method: string, rawPath: string, rawBody?: unknown): Promise<unknown> {
  await new Promise((r) => setTimeout(r, 120)) // petit délai réaliste
  const url = new URL(rawPath, 'http://demo')
  const q = url.searchParams
  const parts = url.pathname.split('/').filter(Boolean)
  const b = readBody(rawBody)
  await convertFiles(b)
  const id = Number(parts[2])
  const result = route(method, parts, q, b, id)
  if (method !== 'GET') {
    save()
    if (storageFull) {
      fail(507, 'La mémoire de la démonstration est pleine : ce dernier ajout disparaîtra au rechargement. Utilisez « Réinitialiser la démo » ou des images plus légères.')
    }
  }
  return result
}

function route(method: string, p: string[], q: URLSearchParams, b: Body, id: number): unknown {
  const [scope, res] = p
  const page = Number(q.get('page') ?? 1)

  // ===== Site public =====
  if (scope === 'public') {
    if (res === 'settings') {
      const { monthly_fee: _f, reminder_template: _t, reminder_auto: _a, reminder_day: _d, phone_country_code: _p, ...pub } = db.settings
      return { logo_url: null, hero_image_url: null, about_image_url: null, ...pub }
    }
    const posts = db.posts.filter(published)
    const startToday = new Date(); startToday.setHours(0, 0, 0, 0)
    const albums = db.albums.filter(published).map(({ photos, ...a }) => ({ ...a, photos_count: photos.length, cover: photos[0] ?? null }))
    if (res === 'home') return {
      news: posts.filter((x) => x.type === 'actualite').sort((a, c) => c.published_at!.localeCompare(a.published_at!)).slice(0, 3),
      upcoming: posts.filter((x) => x.type === 'activite' && x.event_date && new Date(x.event_date) >= startToday).sort((a, c) => a.event_date!.localeCompare(c.event_date!)).slice(0, 3),
      albums: albums.slice(0, 4),
      videos: db.videos.filter(published).slice(0, 2),
    }
    if (res === 'posts' && p[2]) {
      const post = posts.find((x) => x.slug === p[2]) ?? fail(404, 'Page introuvable.')
      return { ...post, photos: post.photos ?? [], videos: db.videos.filter((v) => v.post_id === post.id && published(v)) }
    }
    if (res === 'posts') {
      let list = posts
      if (q.get('type')) list = list.filter((x) => x.type === q.get('type'))
      if (q.get('when') === 'upcoming') list = list.filter((x) => x.event_date && new Date(x.event_date) >= startToday).sort((a, c) => a.event_date!.localeCompare(c.event_date!))
      else if (q.get('when') === 'past') list = list.filter((x) => !x.event_date || new Date(x.event_date) < startToday).sort((a, c) => (c.event_date ?? c.published_at!).localeCompare(a.event_date ?? a.published_at!))
      else list = [...list].sort((a, c) => c.published_at!.localeCompare(a.published_at!))
      return paginate(list, page, 9)
    }
    if (res === 'albums' && p[2]) {
      const a = db.albums.find((x) => x.slug === p[2] && published(x))
      return a ?? fail(404, 'Page introuvable.')
    }
    if (res === 'albums') return paginate(albums, page, 12)
    if (res === 'videos') return paginate(db.videos.filter(published), page, 12)
    if (res === 'team') return [...db.team].filter((t) => t.visible).sort((a, c) => a.position - c.position)
    if (res === 'contact' && method === 'POST') {
      if (b.website) return { ok: true }
      if (!str(b.name)) invalid('name', 'Votre nom est obligatoire.')
      if (!str(b.email) && !str(b.phone)) invalid('email', 'Indiquez un e-mail ou un téléphone.')
      if (!str(b.message)) invalid('message', 'Le message est obligatoire.')
      db.messages.unshift({ id: nextId(db.messages), name: b.name, email: str(b.email), phone: str(b.phone), message: b.message, read_at: null, created_at: nowIso() })
      return { ok: true }
    }
  }

  // ===== Authentification =====
  if (scope === 'auth') {
    if (res === 'login') {
      const u = db.users.find((x) => x.email === String(b.email ?? '').toLowerCase() && x.active)
      if (!u) invalid('email', 'En démonstration, utilisez un des boutons « Entrer comme… ».')
      const token = Object.entries(ROLES).find(([, r]) => r === u!.role)![0]
      return { token, user: { id: u!.id, name: u!.name, email: u!.email, role: u!.role } }
    }
    const u = currentUser() ?? fail(401, 'Session expirée.')
    if (res === 'me') return { id: u.id, name: u.name, email: u.email, role: u.role }
    if (res === 'logout') return undefined
    if (res === 'password') return invalid('current_password', 'Le mot de passe ne peut pas être changé dans la démonstration.')
  }

  if (scope !== 'admin') return fail(404, 'Introuvable.')
  const r = p[1]

  // ===== Tableau de bord =====
  if (r === 'dashboard') {
    const u = requireRole('tresorier', 'editeur')
    const base = { unread_messages: db.messages.filter((m) => !m.read_at).length, posts_published: db.posts.filter(published).length }
    if (!['admin', 'tresorier'].includes(u.role)) return base
    const period = currentPeriod()
    const members = annotate(db.members, period)
    const v = valid()
    const monthly = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 11 + i)
      const k = ym(d)
      return { month: k, total: v.filter((c) => c.paid_at.startsWith(k)).reduce((s, c) => s + Number(c.amount), 0) }
    })
    const year = String(new Date().getFullYear())
    return {
      ...base, period, monthly_fee: fee(),
      collected_this_month: monthly[11].total,
      collected_this_year: v.filter((c) => c.paid_at.startsWith(year)).reduce((s, c) => s + Number(c.amount), 0),
      collected_all_time: v.reduce((s, c) => s + Number(c.amount), 0),
      members_total: members.length, members_active: members.filter((m) => m.active).length,
      members_up_to_date: members.filter((m) => m.status === 'a_jour').length,
      members_late: members.filter((m) => m.status === 'en_retard').length,
      late_members: members.filter((m) => m.status === 'en_retard').slice(0, 8),
      monthly,
      recent: [...v].sort((a, c) => c.id - a.id).slice(0, 6).map(withMember),
    }
  }

  // ===== Membres =====
  if (r === 'members') {
    requireRole('tresorier')
    const period = isPeriod(q.get('period')) ? q.get('period')! : currentPeriod()
    if (!p[2] && method === 'GET') {
      const s = (q.get('search') ?? '').trim().toLowerCase()
      const digits = s.replace(/\D/g, '')
      let list = db.members.filter((m) => !s || `${m.first_name} ${m.last_name}`.toLowerCase().includes(s) || `${m.last_name} ${m.first_name}`.toLowerCase().includes(s) || (digits.length >= 3 && (m.phone ?? '').replace(/\D/g, '').includes(digits)))
      list = [...list].sort((a, c) => a.last_name.localeCompare(c.last_name) || a.first_name.localeCompare(c.first_name))
      let data = annotate(list, period)
      if (q.get('status')) data = data.filter((m) => m.status === q.get('status'))
      return { period, monthly_fee: fee(), data }
    }
    if (!p[2] && method === 'POST') {
      const data = memberInput(b, false)
      const m: any = { id: nextId(db.members), phone: null, address: null, notes: null, active: true, reminders_enabled: true, has_photo: false, ...data, full_name: `${data.first_name} ${data.last_name}` }
      db.members.push(m as any)
      audit('creation', 'Member', m.id, { après: { first_name: m.first_name, last_name: m.last_name } })
      return m
    }
    const m = db.members.find((x) => x.id === id) ?? fail(404, 'Membre introuvable.')
    if (p[3] === 'photo') return (m as any).photo_url ?? fail(404, 'Pas de photo.')
    if (method === 'GET') {
      const [member] = annotate([m], period)
      const list = db.contributions.filter((c) => c.member_id === m.id).sort((a, c) => c.paid_at.localeCompare(a.paid_at) || c.id - a.id).map(withMember)
      const v = list.filter((c) => !c.cancelled_at)
      const byYear: Record<string, number> = {}
      v.forEach((c) => { const y = c.paid_at.slice(0, 4); byYear[y] = (byYear[y] ?? 0) + Number(c.amount) })
      const ids = list.map((c) => c.id)
      return {
        monthly_fee: fee(), member, contributions: list,
        totals: { all: v.reduce((s, c) => s + Number(c.amount), 0), count: v.length, by_year: byYear },
        history: db.audit.filter((a) => (a.subject_type === 'Member' && a.subject_id === m.id) || (a.subject_type === 'Contribution' && ids.includes(a.subject_id))).slice(0, 50),
      }
    }
    if (method === 'PUT') {
      const data = memberInput(b, true)
      const before: Body = {}; const after: Body = {}
      for (const k of Object.keys(data)) if (k !== 'photo_url' && (m as any)[k] !== data[k]) { before[k] = (m as any)[k]; after[k] = data[k] }
      Object.assign(m, data, { full_name: `${data.first_name ?? m.first_name} ${data.last_name ?? m.last_name}` })
      if (Object.keys(after).length) audit('modification', 'Member', m.id, { avant: before, après: after })
      return m
    }
    if (method === 'DELETE') {
      if (db.contributions.some((c) => c.member_id === m.id)) fail(422, 'Ce membre a des cotisations enregistrées : il ne peut pas être supprimé. Désactivez-le à la place.')
      db.members = db.members.filter((x) => x.id !== m.id)
      audit('suppression', 'Member', m.id)
      return undefined
    }
  }

  // ===== Cotisations =====
  if (r === 'contributions') {
    const u = requireRole('tresorier')
    if (!p[2] && method === 'GET') {
      let list = [...db.contributions].sort((a, c) => c.paid_at.localeCompare(a.paid_at) || c.id - a.id)
      if (q.get('period')) list = list.filter((c) => c.period === q.get('period'))
      if (q.get('month')) list = list.filter((c) => c.paid_at.startsWith(q.get('month')!))
      if (q.get('method')) list = list.filter((c) => c.method === q.get('method'))
      if (q.get('with_cancelled') !== '1') list = list.filter((c) => !c.cancelled_at)
      const res = paginate(list, page, 30)
      return { ...res, data: res.data.map(withMember) }
    }
    if (!p[2] && method === 'POST') {
      const m = db.members.find((x) => x.id === Number(b.member_id)) ?? invalid('member_id', 'Choisissez un membre.')
      if (!m.active) fail(422, "Ce membre est désactivé. Réactivez-le avant d'enregistrer un paiement.")
      const data = contributionInput(b, false)
      const nid = nextId(db.contributions)
      const c: any = { id: nid, receipt_number: `DTT-${data.paid_at.slice(0, 4)}-${String(nid).padStart(5, '0')}`, member_id: m.id, note: null, ...data, recorded_by: u.id, cancelled_at: null, cancelled_by: null, cancel_reason: null, created_at: nowIso() }
      db.contributions.push(c as any)
      audit('paiement', 'Contribution', c.id, { après: { receipt_number: c.receipt_number, amount: c.amount, period: c.period, method: c.method } })
      return withMember(c)
    }
    const c = db.contributions.find((x) => x.id === id) ?? fail(404, 'Paiement introuvable.')
    if (p[3] === 'cancel') {
      if (c.cancelled_at) fail(422, 'Ce paiement est déjà annulé.')
      if (!str(b.reason) || String(b.reason).trim().length < 3) invalid('reason', 'Indiquez le motif (3 caractères minimum).')
      Object.assign(c, { cancelled_at: nowIso(), cancelled_by: u.id, cancel_reason: String(b.reason).trim() })
      audit('annulation', 'Contribution', c.id, { motif: c.cancel_reason })
      return withMember(c)
    }
    if (method === 'PUT') {
      if (c.cancelled_at) fail(422, 'Un paiement annulé ne peut plus être modifié.')
      if (!str(b.reason) || String(b.reason).trim().length < 3) invalid('reason', 'Le motif de la correction est obligatoire.')
      const { member_id: _m, reason: _r, ...rest } = b
      const data = contributionInput(rest, true)
      const before: Body = {}; const after: Body = {}
      for (const k of Object.keys(data)) if ((c as any)[k] !== data[k]) { before[k] = (c as any)[k]; after[k] = data[k] }
      Object.assign(c, data)
      if (Object.keys(after).length) audit('correction', 'Contribution', c.id, { motif: b.reason, avant: before, après: after })
      return withMember(c)
    }
  }

  // ===== Rappels WhatsApp =====
  if (r === 'reminders') {
    const u = requireRole('tresorier')
    const period = isPeriod(q.get('period') ?? b.period) ? (q.get('period') ?? b.period) : currentPeriod()
    if (p[2] === 'preview') return { period, api_configured: true, auto_enabled: db.settings.reminder_auto === '1', reminder_day: Number(db.settings.reminder_day || 10), candidates: reminderCandidates(period) }
    const record = (c: any, mode: string, status: string) => {
      db.reminders.unshift({ id: nextId(db.reminders), member_id: c.member.id, member: { id: c.member.id, first_name: c.member.first_name, last_name: c.member.last_name, full_name: c.member.full_name }, period, channel: 'whatsapp', mode, status, phone: c.phone, message: c.message, error: null, automatic: false, sender: { id: u.id, name: u.name }, created_at: nowIso() })
      audit('rappel', 'Member', c.member.id, { période: period, mode })
    }
    if (p[2] === 'link') {
      const c = reminderCandidates(period).find((x) => x.member.id === Number(b.member_id))
      if (!c?.can_send) fail(422, 'Ce membre ne peut pas recevoir de rappel WhatsApp.')
      record(c, 'lien', 'ouvert')
      return { ok: true }
    }
    if (p[2] === 'send') {
      const ids: number[] = (b.member_ids ?? []).map(Number)
      const list = reminderCandidates(period).filter((c) => c.can_send && ids.includes(c.member.id))
      list.forEach((c) => record(c, 'api', 'envoye')) // démo : envoi simulé, rien ne part réellement
      return { sent: list.length, failed: [], skipped: ids.length - list.length }
    }
    let list = db.reminders
    if (q.get('period')) list = list.filter((x) => x.period === q.get('period'))
    return paginate(list, page, 30)
  }

  // ===== Publications =====
  if (r === 'posts') {
    const u = requireRole('editeur')
    if (!p[2] && method === 'GET') {
      let list = [...db.posts].sort((a, c) => c.id - a.id)
      if (q.get('type')) list = list.filter((x) => x.type === q.get('type'))
      return paginate(list, page, 20)
    }
    const input = () => {
      const d: Body = {}
      for (const k of ['type', 'title', 'excerpt', 'body', 'location']) if (k in b) d[k] = str(b[k])
      for (const k of ['event_date', 'published_at']) if (k in b) d[k] = str(b[k])
      if ('title' in b && !d.title) invalid('title', 'Le titre est obligatoire.')
      if (b.cover instanceof File) d.cover_url = fileUrl(b.cover)
      if (bool(b.remove_cover)) d.cover_url = null
      return d
    }
    const syncMedia = (post: any) => {
      const removed = (b.remove_photo_ids ?? []).map(Number)
      post.photos = (post.photos ?? []).filter((x: any) => !removed.includes(x.id))
      let pid = db.posts.flatMap((x: any) => x.photos ?? []).reduce((m: number, x: any) => Math.max(m, x.id), 0)
      for (const f of (b.photos ?? []).filter((x: unknown) => x instanceof File)) post.photos.push({ id: ++pid, url: fileUrl(f)!, caption: null })
      if (bool(b.video_ids_sent) || b.video_ids) {
        const ids = (b.video_ids ?? []).map(Number)
        for (const v of db.videos) {
          if (ids.includes(v.id)) v.post_id = post.id
          else if (v.post_id === post.id) v.post_id = null
        }
      }
    }
    const withMedia = (post: any) => ({ ...post, photos: post.photos ?? [], videos: db.videos.filter((v) => v.post_id === post.id) })
    if (!p[2] && method === 'POST') {
      const d = input()
      const post: any = { id: nextId(db.posts), slug: `${slugify(d.title)}-${Date.now() % 10000}`, excerpt: null, body: null, event_date: null, location: null, cover_url: null, published_at: null, ...d, type: d.type ?? 'actualite', author: { id: u.id, name: u.name } }
      db.posts.push(post as any)
      syncMedia(post)
      audit('creation', 'Post', post.id, { titre: post.title })
      return withMedia(post)
    }
    const post = db.posts.find((x) => x.id === id) ?? fail(404, 'Publication introuvable.')
    if (method === 'GET') return withMedia(post)
    if (method === 'PUT') { Object.assign(post, input()); syncMedia(post); audit('modification', 'Post', post.id, { titre: post.title }); return withMedia(post) }
    if (method === 'DELETE') {
      for (const v of db.videos) if (v.post_id === id) v.post_id = null
      db.posts = db.posts.filter((x) => x.id !== id); audit('suppression', 'Post', id, { titre: post.title }); return undefined }
  }

  // ===== Albums et photos =====
  if (r === 'albums' || r === 'photos') {
    requireRole('editeur')
    if (r === 'photos') {
      for (const a of db.albums) {
        const ph = a.photos.find((x: any) => x.id === id)
        if (!ph) continue
        if (method === 'DELETE') a.photos = a.photos.filter((x: any) => x.id !== id)
        else Object.assign(ph, { caption: str(b.caption) })
        return ph
      }
      return fail(404, 'Photo introuvable.')
    }
    if (!p[2] && method === 'GET') return [...db.albums].sort((a, c) => (c.event_date ?? '').localeCompare(a.event_date ?? '')).map(({ photos, ...a }) => ({ ...a, photos_count: photos.length, cover: photos[0] ?? null }))
    if (!p[2] && method === 'POST') {
      if (!str(b.title)) invalid('title', 'Le titre est obligatoire.')
      const a = { id: nextId(db.albums), title: b.title, slug: `${slugify(b.title)}-${Date.now() % 10000}`, description: str(b.description), event_date: str(b.event_date), published_at: str(b.published_at), photos: [] as any[] }
      db.albums.push(a as any)
      return a
    }
    const a = db.albums.find((x) => x.id === id) ?? fail(404, 'Album introuvable.')
    if (p[3] === 'photos') {
      let pid = db.albums.flatMap((x) => x.photos).reduce((m, x) => Math.max(m, x.id), 0)
      const added = (b.photos ?? []).filter((f: unknown) => f instanceof File).map((f: File) => ({ id: ++pid, album_id: a.id, url: fileUrl(f)!, caption: null, position: a.photos.length + 1 }))
      a.photos.push(...added)
      return added
    }
    if (method === 'GET') return a
    if (method === 'PUT') { Object.assign(a, { title: b.title ?? a.title, description: str(b.description), event_date: str(b.event_date), published_at: str(b.published_at) }); return a }
    if (method === 'DELETE') { db.albums = db.albums.filter((x) => x.id !== id); return undefined }
  }

  // ===== Vidéos =====
  if (r === 'videos') {
    requireRole('editeur')
    if (!p[2] && method === 'GET') return [...db.videos].sort((a, c) => c.id - a.id)
    if (!p[2] && method === 'POST') {
      if (!str(b.title)) invalid('title', 'Le titre est obligatoire.')
      const yt = String(b.youtube_url ?? '').match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/)?.[1] ?? null
      const file = b.file instanceof File ? fileUrl(b.file) : null
      if (!yt && !file) invalid('youtube_url', 'Indiquez un lien YouTube valide ou un fichier vidéo.')
      const v = { id: nextId(db.videos), title: b.title, description: str(b.description), youtube_id: yt, file_url: file, published_at: str(b.published_at) }
      db.videos.push(v as any)
      return v
    }
    const v = db.videos.find((x) => x.id === id) ?? fail(404, 'Vidéo introuvable.')
    if (method === 'PUT') { if ('published_at' in b) v.published_at = str(b.published_at); return v }
    if (method === 'DELETE') { db.videos = db.videos.filter((x) => x.id !== id); return undefined }
  }

  // ===== Bureau =====
  if (r === 'team') {
    requireRole('editeur')
    if (!p[2] && method === 'GET') return [...db.team].sort((a, c) => a.position - c.position)
    const input = () => {
      const d: Body = {}
      for (const k of ['name', 'role_title', 'bio']) if (k in b) d[k] = str(b[k])
      if ('visible' in b) d.visible = bool(b.visible)
      if ('position' in b) d.position = Number(b.position)
      if ('name' in b && !d.name) invalid('name', 'Le nom est obligatoire.')
      if ('role_title' in b && !d.role_title) invalid('role_title', 'La fonction est obligatoire.')
      if (b.photo instanceof File) d.photo_url = fileUrl(b.photo)
      if (bool(b.remove_photo)) d.photo_url = null
      return d
    }
    if (!p[2] && method === 'POST') {
      const t: any = { id: nextId(db.team), bio: null, photo_url: null, visible: true, position: db.team.reduce((m, x) => Math.max(m, x.position), 0) + 1, ...input() }
      if (!t.name) invalid('name', 'Le nom est obligatoire.')
      if (!t.role_title) invalid('role_title', 'La fonction est obligatoire.')
      db.team.push(t)
      return t
    }
    const t = db.team.find((x) => x.id === id) ?? fail(404, 'Introuvable.')
    if (method === 'PUT') { Object.assign(t, input()); return t }
    if (method === 'DELETE') { db.team = db.team.filter((x) => x.id !== id); return undefined }
  }

  // ===== Messages =====
  if (r === 'messages') {
    requireRole('editeur')
    if (!p[2]) return paginate(db.messages, page, 30)
    const m = db.messages.find((x) => x.id === id) ?? fail(404, 'Message introuvable.')
    if (p[3] === 'read') { m.read_at = m.read_at ? null : nowIso(); return m }
    if (method === 'DELETE') { db.messages = db.messages.filter((x) => x.id !== id); return undefined }
  }

  // ===== Administration =====
  if (r === 'users') {
    const me = requireRole()
    if (method === 'GET') return db.users
    if (method === 'POST') {
      if (!str(b.name)) invalid('name', 'Le nom est obligatoire.')
      if (!/^\S+@\S+\.\S+$/.test(String(b.email ?? ''))) invalid('email', 'Adresse e-mail invalide.')
      if (db.users.some((u) => u.email === String(b.email).toLowerCase())) invalid('email', 'Cette adresse est déjà utilisée.')
      if (String(b.password ?? '').length < 8) invalid('password', '8 caractères minimum.')
      const u = { id: nextId(db.users), name: b.name, email: String(b.email).toLowerCase(), role: b.role, active: true, created_at: nowIso() }
      db.users.push(u)
      audit('creation', 'User', u.id, { nom: u.name, rôle: u.role })
      return u
    }
    if (method === 'DELETE') {
      const target = db.users.find((x) => x.id === id) ?? fail(404, 'Compte introuvable.')
      if (target.id === me.id) fail(422, 'Vous ne pouvez pas supprimer votre propre compte.')
      db.users = db.users.filter((x) => x.id !== id)
      audit('suppression', 'User', id, { nom: target.name, email: target.email })
      return undefined
    }
    const u = db.users.find((x) => x.id === id) ?? fail(404, 'Compte introuvable.')
    if (u.id === me.id && ((b.role && b.role !== 'admin') || b.active === false)) fail(422, "Vous ne pouvez pas retirer vos propres droits d'administrateur.")
    Object.assign(u, { name: b.name ?? u.name, email: b.email ?? u.email, role: b.role ?? u.role, active: b.active ?? u.active })
    audit('modification', 'User', u.id, { après: { name: u.name, role: u.role, active: u.active } })
    return u
  }
  if (r === 'settings' && p[2] === 'images') {
    requireRole()
    for (const k of ['logo', 'hero_image', 'about_image']) {
      if (b[k] instanceof File) db.settings[`${k}_url`] = fileUrl(b[k])!
      if (bool(b[`remove_${k}`])) delete db.settings[`${k}_url`]
    }
    return db.settings
  }
  if (r === 'settings') {
    requireRole()
    if (method === 'PUT') {
      for (const [k, v] of Object.entries(b)) db.settings[k] = v == null ? '' : String(v)
      audit('parametres', 'Setting', null, { clés: Object.keys(b) })
    }
    return db.settings
  }
  if (r === 'audit') {
    requireRole()
    const t = q.get('subject_type')
    return paginate(t ? db.audit.filter((a) => a.subject_type === t) : db.audit, page, 50)
  }

  return fail(404, 'Fonction indisponible dans la démonstration.')
}

// ---------- Fichiers : reçu et export ----------
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!)

export function demoFile(path: string): { blob: Blob; name: string; open?: boolean } {
  requireRole('tresorier')
  const url = new URL(path, 'http://demo')
  const parts = url.pathname.split('/').filter(Boolean)
  if (parts[1] === 'contributions' && parts[3] === 'receipt') {
    const c = withMember(db.contributions.find((x) => x.id === Number(parts[2])) ?? fail(404, 'Paiement introuvable.'))
    const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Reçu ${esc(c.receipt_number)}</title>
<style>body{font-family:system-ui,sans-serif;color:#1d2a24;max-width:560px;margin:30px auto;padding:0 20px}.h{display:flex;align-items:center;gap:14px;border-bottom:3px solid #c9a227;padding-bottom:12px}
.h img{width:64px}.n{font-size:20px;font-weight:700;color:#0e5c3c}h1{font-size:18px;color:#0e5c3c;margin:0 0 0 auto;text-align:right}td{padding:8px;border-bottom:1px solid #e3e9e5}td:first-child{color:#5b6b63;width:40%}
table{width:100%;border-collapse:collapse;margin:16px 0}.a{background:#fbf6e6;border-left:4px solid #c9a227;padding:12px;font-size:18px;font-weight:700}.x{border:2px solid #b42318;color:#b42318;padding:8px;text-align:center;font-weight:700;margin-top:12px}
.d{background:#0e5c3c;color:#fff;padding:8px 12px;border-radius:8px;font-size:13px;margin-bottom:16px}@media print{.d,button{display:none}}</style>
<div class="d">Version de démonstration : dans la vraie plateforme, ce reçu est un fichier PDF.</div>
<div class="h"><img src="${db.settings.logo_url || location.origin + '/logo.png'}" alt=""><div><div class="n">${esc(db.settings.site_name)}</div><small>${esc(db.settings.contact_address)}</small></div><h1>REÇU DE COTISATION<br><small>N° ${esc(c.receipt_number)}</small></h1></div>
${c.cancelled_at ? `<div class="x">PAIEMENT ANNULÉ — ${esc(c.cancel_reason)}</div>` : ''}
<table><tr><td>Reçu de</td><td><b>${esc(c.member?.full_name)}</b></td></tr><tr><td>Date du paiement</td><td>${new Date(c.paid_at).toLocaleDateString('fr-FR')}</td></tr>
<tr><td>Période concernée</td><td>${esc(periodLabel(c.period))}</td></tr><tr><td>Mode de paiement</td><td>${esc(c.method_label)}</td></tr>${c.note ? `<tr><td>Note</td><td>${esc(c.note)}</td></tr>` : ''}</table>
<div class="a">Montant reçu : ${esc(money(Number(c.amount)))}</div>
<p style="color:#5b6b63;font-size:13px;margin-top:24px">Enregistré par ${esc(c.recorder?.name)}</p><button onclick="print()">Imprimer</button></html>`
    return { blob: new Blob([html], { type: 'text/html' }), name: `recu-${c.receipt_number}.html`, open: true }
  }
  if (parts[1] === 'export') {
    const period = isPeriod(url.searchParams.get('period')) ? url.searchParams.get('period')! : currentPeriod()
    const labels: Record<string, string> = { a_jour: 'À jour', en_retard: 'En retard', inactif: 'Inactif' }
    const rows = [['Nom', 'Prénom', 'Téléphone', `Statut (${period})`, 'Total cotisé', 'Dernier paiement']]
    annotate(db.members, period).sort((a, c) => a.last_name.localeCompare(c.last_name)).forEach((m) => rows.push([m.last_name, m.first_name, m.phone ?? '', labels[m.status], String(m.total_paid).replace('.', ','), m.last_payment_at ?? '']))
    const csv = '\ufeff' + rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\r\n')
    return { blob: new Blob([csv], { type: 'text/csv;charset=utf-8' }), name: `daara-membres-${period}.csv` }
  }
  return fail(404, 'Fichier indisponible dans la démonstration.')
}

