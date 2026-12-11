import { useEffect, useState } from 'react'
import * as api from '../api.js'
import {
  clearAccessToken,
  getAccessToken,
  saveAccessToken,
} from '../utils/tokenStorage.js'
import { AuthContext } from './AuthContext.js'

function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState(() =>
    getAccessToken() ? 'checking' : 'ready',
  )

  useEffect(() => {
    api.setUnauthorizedHandler(() => {
      setUser(null)
    })
  }, [])

  useEffect(() => {
    if (!getAccessToken()) {
      return
    }
    const controller = new AbortController()
    let ignore = false

    api
      .fetchMe({ signal: controller.signal })
      .then((me) => {
        if (!ignore && !controller.signal.aborted) {
          setUser(me)
          setStatus('ready')
        }
      })
      .catch((err) => {
        if (err.name === 'AbortError') {
          return
        }
        if (!ignore && !controller.signal.aborted) {
          clearAccessToken()
          setUser(null)
          setStatus('ready')
        }
      })

    return () => {
      ignore = true
      controller.abort()
    }
  }, [])

  async function login(username, password) {
    const tokens = await api.login(username, password)
    saveAccessToken(tokens.access)
    const me = await api.fetchMe()
    setUser(me)
    setStatus('ready')
  }

  async function register(data) {
    await api.register(data)
    await login(data.username, data.password)
  }

  async function updateProfile(data) {
    const updated = await api.updateMe(data)
    setUser(updated)
    return updated
  }

  async function logout() {
    try {
      await api.logout()
    } catch {
      // игнорируем сетевые ошибки при очистке cookie
    }
    clearAccessToken()
    setUser(null)
    setStatus('ready')
  }

  const value = { user, status, login, register, logout, updateProfile }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export default AuthProvider
