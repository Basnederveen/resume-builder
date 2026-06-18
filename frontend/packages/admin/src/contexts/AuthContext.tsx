import React, { createContext, useContext, useState, useEffect } from 'react'
import { adminLogin as apiLogin, adminLogout as apiLogout, isAdminAuthenticated } from '../services/adminAuth'

interface AuthContextType {
  isLoading: boolean
  isAuthenticated: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    setIsAuthenticated(isAdminAuthenticated())
    setIsLoading(false)
  }, [])

  const login = async (username: string, password: string): Promise<void> => {
    await apiLogin(username, password)
    setIsAuthenticated(true)
  }

  const logout = () => {
    apiLogout()
    setIsAuthenticated(false)
  }

  return (
    <AuthContext.Provider value={{ isLoading, isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
