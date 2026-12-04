export type Settings = {
  theme: number
  sound: boolean
  coordinates: boolean
  legalMoves: boolean
  animations: boolean
  evalBar: boolean
}

const KEY = 'qchess-settings'

export const DEFAULT_SETTINGS: Settings = {
  theme: 0,
  sound: true,
  coordinates: true,
  legalMoves: true,
  animations: true,
  evalBar: true,
}

export const THEMES = [
  { id: 0, name: 'Green', light: '#ebecd0', dark: '#779556' },
  { id: 1, name: 'Walnut', light: '#f0d9b5', dark: '#b58863' },
  { id: 2, name: 'Ice', light: '#dee3e6', dark: '#8ca2ad' },
  { id: 3, name: 'Ocean', light: '#dbe8ef', dark: '#487a97' },
  { id: 4, name: 'Grape', light: '#e8dfef', dark: '#8367a8' },
]

export function loadSettings(): Settings {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<Settings>
    return { ...DEFAULT_SETTINGS, ...stored }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(settings: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings))
  } catch {
    /* Settings are optional. */
  }
}
