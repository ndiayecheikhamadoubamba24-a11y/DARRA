/** « membre » : espace personnel seulement, aucun accès à l'administration. */
export type Role = 'admin' | 'tresorier' | 'editeur' | 'membre'

export interface User {
  id: number
  name: string
  email: string
  role: Role
  active?: boolean
  has_member?: boolean
  member_id?: number | null
}

export type MemberStatus = 'a_jour' | 'en_retard' | 'inactif'

export interface Member {
  id: number
  first_name: string
  last_name: string
  full_name: string
  phone: string | null
  address: string | null
  joined_at: string
  active: boolean
  reminders_enabled: boolean
  notes: string | null
  has_photo: boolean
  status?: MemberStatus
  paid_for_period?: number
  total_paid?: number
  last_payment_at?: string | null
}

export type Method = 'especes' | 'virement' | 'mobile_money'

export interface Contribution {
  id: number
  receipt_number: string
  member_id: number
  member?: { id: number; first_name: string; last_name: string; full_name: string }
  amount: string
  paid_at: string
  period: string
  method: Method
  method_label: string
  note: string | null
  recorded_by: number
  recorder?: { id: number; name: string }
  canceller?: { id: number; name: string } | null
  cancelled_at: string | null
  cancel_reason: string | null
  created_at: string
}

export interface AuditEntry {
  id: number
  user: { id: number; name: string } | null
  action: string
  subject_type: string
  subject_id: number | null
  changes: Record<string, unknown> | null
  created_at: string
}

export interface Post {
  id: number
  /** Textes espagnols, visibles dans l'administration seulement. */
  es?: Record<string, string | null> | null
  type: 'actualite' | 'activite'
  title: string
  slug: string
  excerpt: string | null
  body: string | null
  event_date: string | null
  location: string | null
  cover_url: string | null
  published_at: string | null
  author?: { id: number; name: string } | null
  photos?: PostPhoto[]
  videos?: Video[]
}

export interface PostPhoto {
  id: number
  url: string
  caption: string | null
}

export interface Photo {
  id: number
  /** Textes espagnols, visibles dans l'administration seulement. */
  es?: Record<string, string | null> | null
  album_id: number
  url: string
  caption: string | null
  position: number
}

export interface Album {
  id: number
  /** Textes espagnols, visibles dans l'administration seulement. */
  es?: Record<string, string | null> | null
  title: string
  slug: string
  description: string | null
  event_date: string | null
  published_at: string | null
  photos_count?: number
  cover?: Photo | null
  photos?: Photo[]
}

export interface Video {
  id: number
  /** Textes espagnols, visibles dans l'administration seulement. */
  es?: Record<string, string | null> | null
  post_id?: number | null
  title: string
  description: string | null
  youtube_id: string | null
  file_url: string | null
  published_at: string | null
}

export interface Paginated<T> {
  data: T[]
  current_page: number
  last_page: number
  total: number
}

export type Settings = Record<string, string | null>

export interface ReminderCandidate {
  member: Pick<Member, 'id' | 'first_name' | 'last_name' | 'full_name' | 'phone' | 'reminders_enabled' | 'last_payment_at' | 'paid_for_period'>
  phone: string | null
  can_send: boolean
  reason: 'refuse' | 'sans_numero' | null
  message: string
  link: string | null
  reminded_count: number
  last_reminded_at: string | null
}

export interface Reminder {
  id: number
  member_id: number
  member?: { id: number; first_name: string; last_name: string; full_name: string }
  period: string
  mode: 'lien' | 'api'
  status: 'ouvert' | 'envoye' | 'echec'
  phone: string
  message: string
  error: string | null
  automatic: boolean
  sender?: { id: number; name: string } | null
  created_at: string
}

export interface TeamMember {
  id: number
  /** Textes espagnols, visibles dans l'administration seulement. */
  es?: Record<string, string | null> | null
  name: string
  role_title: string
  bio: string | null
  photo_url: string | null
  position: number
  visible: boolean
}

export interface Highlight {
  id: number
  /** Textes espagnols, visibles dans l'administration seulement. */
  es?: Record<string, string | null> | null
  placement?: 'section' | 'activity'
  icon?: 'coran' | 'causerie' | 'social' | 'jeunesse' | null
  eyebrow: string | null
  title: string
  body: string | null
  image_url: string | null
  link_label: string | null
  link_url: string | null
  position: number
  visible: boolean
}

/** Question à choix du formulaire d'adhésion. */
export interface MembershipQuestion {
  id: number
  question: string
  options: string[]
  es?: { question?: string | null; options?: (string | null)[] } | null
  multiple: boolean
  required: boolean
  visible: boolean
  position: number
}
