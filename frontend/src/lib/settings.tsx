import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from './api'
import { setCurrency } from './format'
import type { Settings } from './types'

const Ctx = createContext<{ settings: Settings; reload: () => void }>({ settings: {}, reload: () => undefined })

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>({})
  const load = () => {
    api
      .get<Settings>('/public/settings')
      .then((s) => {
        setCurrency(s.currency)
        setSettings(s)
      })
      .catch(() => undefined)
  }
  useEffect(load, [])
  return <Ctx.Provider value={{ settings, reload: load }}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useSettings = () => useContext(Ctx)

/** Valeur d'un paramètre, avec valeur par défaut si vide. */
// eslint-disable-next-line react-refresh/only-export-components
export const useSetting = (key: string, fallback = '') => {
  const v = useContext(Ctx).settings[key]
  return v && v.trim() ? v : fallback
}

/** Logo du Daara : celui envoyé dans les Paramètres, sinon le logo d'origine. */
export function Logo(props: React.ImgHTMLAttributes<HTMLImageElement>) {
  const src = useSetting('logo_url', '/logo.png')
  return <img alt="" {...props} src={src} />
}
