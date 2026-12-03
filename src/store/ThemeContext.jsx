import { createContext, useContext, useState } from 'react'
import { ThemeProvider as DsThemeProvider } from '@windesign-ds/react'

// The design system's ThemeProvider owns light/dark (data-theme on <html>).
// This wrapper keeps the app's own storage key and the { theme, setTheme, toggle } API.
const ThemeCtx = createContext(null)
const KEY = 'wd-theme'

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    try { return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light' } catch { return 'light' }
  })
  const setTheme = (t) => {
    setThemeState(t)
    try { localStorage.setItem(KEY, t) } catch {}
  }
  const toggle = () => setTheme(theme === 'dark' ? 'light' : 'dark')
  return (
    <DsThemeProvider theme={theme} storageKey={null} brandStorageKey={null} accentStorageKey={null}>
      <ThemeCtx.Provider value={{ theme, setTheme, toggle }}>{children}</ThemeCtx.Provider>
    </DsThemeProvider>
  )
}

export const useTheme = () => useContext(ThemeCtx)
