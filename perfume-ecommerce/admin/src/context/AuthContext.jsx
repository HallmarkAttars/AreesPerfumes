import { createContext, useCallback, useContext, useState } from 'react'
import { login as apiLogin } from '../services/mockApi'

const AuthContext = createContext(null)
const STORAGE_KEY = 'ad_admin_auth'

function readStoredAdmin() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(readStoredAdmin)

  const login = useCallback(async (email, password) => {
    const res = await apiLogin(email, password)
    if (res.success) {
      setAdmin(res.admin)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(res.admin))
    }
    return res
  }, [])

  const logout = useCallback(() => {
    setAdmin(null)
    localStorage.removeItem(STORAGE_KEY)
  }, [])

  return (
    <AuthContext.Provider value={{ admin, isAuthenticated: Boolean(admin), login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
