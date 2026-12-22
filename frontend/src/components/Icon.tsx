/** Petites icônes du site (traits simples, couleur du texte). */
const PATHS = {
  pin: 'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Zm0-9a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z',
  mail: 'M3.5 6h17v12h-17zM4 6.5l8 6.5 8-6.5',
  phone: 'M6.5 3.5 9.5 4l1.2 4-2 1.6a13 13 0 0 0 5.7 5.7l1.6-2 4 1.2.5 3c0 1.7-1.3 3-3 3A14.5 14.5 0 0 1 3.5 6.5c0-1.7 1.3-3 3-3Z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7.5 8.5c.6-3.9 3.7-6 7.5-6s6.9 2.1 7.5 6z',
  search: 'M10.8 17.6a6.8 6.8 0 1 0 0-13.6 6.8 6.8 0 0 0 0 13.6Zm5-1.8L21 21',
  chevron: 'm6 9.5 6 6 6-6',
  arrow: 'M4.5 12h15m-6-6 6 6-6 6',
  calendar: 'M4 6h16v14.5H4zM4 10.5h16M8 3.5V8m8-4.5V8M8 14h.1M12 14h.1M16 14h.1M8 17.3h.1M12 17.3h.1',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-14.5V12l3.5 2.2',
  coran: 'M12 6.5C10 5 7 4.5 3.5 4.8v13.4c3.5-.3 6.5.2 8.5 1.7 2-1.5 5-2 8.5-1.7V4.8C17 4.5 14 5 12 6.5Zm0 0v13.2',
  causerie: 'M12 11.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-6.5 0a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4Zm13 0a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4ZM7 19v-1.5c0-2 2-3.5 5-3.5s5 1.5 5 3.5V19zM2 17.5V17c0-1.7 1.4-2.8 3.5-2.8M22 17.5V17c0-1.7-1.4-2.8-3.5-2.8',
  social: 'M12 20S3.5 14.8 3.5 9.2A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.5 2.4C20.5 14.8 12 20 12 20Z',
  jeunesse: 'm12 4.5 10 5-10 5-10-5zM6 12v4.5c1.6 1.6 3.7 2.3 6 2.3s4.4-.7 6-2.3V12m4-2.5V16',
  sport: 'M7 4h10v5.5a5 5 0 0 1-10 0zm0 2H3.5c0 3 1.2 4.7 3.7 5M17 6h3.5c0 3-1.2 4.7-3.7 5M12 14.5V18m-4 2.5h8M9.5 18h5',
  news: 'M4 10v4h3l8 4.5v-13L7 10zm14.5-1a4 4 0 0 1 0 6M7.5 14l1.5 5.5h2.5L10.5 16',
  image: 'M3.5 5h17v14h-17zm0 11 5-5 4 4 2.5-2.5 5.5 5M15.5 9.5h.1',
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 20, solid = false }: { name: IconName; size?: number; solid?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={solid ? 'currentColor' : 'none'} stroke="currentColor"
      strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} fillRule="evenodd" />
    </svg>
  )
}

const BRANDS = {
  facebook: 'M13.6 21v-7.7h2.6l.4-3h-3V8.4c0-.9.2-1.5 1.5-1.5h1.6V4.2c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H8v3h2.5V21z',
  youtube: 'M21.5 8.2c-.2-1.1-.9-1.9-2-2.1C17.8 5.7 12 5.7 12 5.7s-5.8 0-7.5.4c-1.1.2-1.8 1-2 2.1-.4 2.5-.4 5.1 0 7.6.2 1.1.9 1.9 2 2.1 1.7.4 7.5.4 7.5.4s5.8 0 7.5-.4c1.1-.2 1.8-1 2-2.1.4-2.5.4-5.1 0-7.6ZM10 15.2V8.8l5.5 3.2z',
  instagram: 'M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V8a3 3 0 0 0-3-3zm4 2.7a4.3 4.3 0 1 1 0 8.6 4.3 4.3 0 0 1 0-8.6Zm0 2a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6Zm4.7-3.5a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2Z',
  tiktok: 'M15.5 3c.3 2.3 1.7 3.9 4 4.1v2.9c-1.5 0-2.8-.4-4-1.2v5.7c0 7-9.5 7.7-10.9 2.2-.9-3.7 1.8-6.9 5.9-6.5v3.1c-2-.4-3.3.8-2.9 2.4.6 2.2 4.7 1.9 4.7-1.5V3z',
  whatsapp: 'M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Zm0 2a7 7 0 1 1-3.8 12.9l-2.4.6.7-2.3A7 7 0 0 1 12 5Zm-2.9 3.3c-1 .3-1.4 1.4-1 2.7.7 2.3 3.2 4.8 5.6 5.3 1.3.3 2.4-.3 2.6-1.5.1-.6 0-.7-.5-.9l-1.5-.7c-.3-.1-.5-.1-.7.2l-.6.7c-1.4-.5-2.5-1.5-3.2-2.8l.6-.8c.1-.2.1-.4 0-.6l-.6-1.4c-.1-.2-.3-.3-.7-.2Z',
} as const

export type BrandName = keyof typeof BRANDS

export function BrandIcon({ name, size = 22 }: { name: BrandName; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d={BRANDS[name]} /></svg>
}

/** Silhouette de mosquée, utilisée comme ornement. */
export function MosqueMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 80" fill="currentColor" aria-hidden="true">
      <path d="M59 8.5a5 5 0 1 0 4.5 7.3A6 6 0 0 1 59 8.5Z" />
      <path d="M60 18c1 6 22 11 22 26v4h7v-7c0-4 5-5 5.5-8 .5 3 5.5 4 5.5 8v7h4V26l3-6 3 6v22h4v26H70V62a10 10 0 0 0-20 0v12H6V48h4V26l3-6 3 6v22h4v-7c0-4 5-5 5.5-8 .5 3 5.5 4 5.5 8v7h7v-4c0-15 21-20 22-26Z" />
    </svg>
  )
}
