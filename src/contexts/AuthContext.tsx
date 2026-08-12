import { createContext, ReactNode, useContext, useMemo } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { hashPassword } from '../hooks/crypto'
import { PublicUser, User, UserRole } from '../types'

interface AuthContextValue {
  currentUser: PublicUser | null
  signup: (name: string, email: string, password: string, role: UserRole) => Promise<string | null>
  login: (email: string, password: string) => Promise<string | null>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function toPublic(u: User): PublicUser {
  return { id: u.id, name: u.name, email: u.email, role: u.role }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useLocalStorage<User[]>('haven.users', [])
  const [sessionUserId, setSessionUserId] = useLocalStorage<string | null>(
    'haven.session',
    null
  )

  const currentUser = useMemo(() => {
    const u = users.find((u) => u.id === sessionUserId)
    return u ? toPublic(u) : null
  }, [users, sessionUserId])

  async function signup(
    name: string,
    email: string,
    password: string,
    role: UserRole
  ): Promise<string | null> {
    const normalized = email.trim().toLowerCase()
    if (!name.trim() || !normalized || password.length < 6) {
      return 'Please fill in every field. Passwords need at least 6 characters.'
    }
    if (users.some((u) => u.email === normalized)) {
      return 'An account with that email already exists — try signing in instead.'
    }
    const passwordHash = await hashPassword(password)
    const newUser: User = {
      id: `u${Date.now()}`,
      name: name.trim(),
      email: normalized,
      passwordHash,
      role,
      createdAt: new Date().toISOString(),
    }
    setUsers((prev) => [...prev, newUser])
    setSessionUserId(newUser.id)
    return null
  }

  async function login(email: string, password: string): Promise<string | null> {
    const normalized = email.trim().toLowerCase()
    const user = users.find((u) => u.email === normalized)
    if (!user) return 'No account found with that email.'
    const passwordHash = await hashPassword(password)
    if (passwordHash !== user.passwordHash) return 'Incorrect password.'
    setSessionUserId(user.id)
    return null
  }

  function logout() {
    setSessionUserId(null)
  }

  return (
    <AuthContext.Provider value={{ currentUser, signup, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
