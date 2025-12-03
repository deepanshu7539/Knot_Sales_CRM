// Authentication utility functions

// Generate unique session ID for this tab
const getSessionId = () => {
  let sessionId = sessionStorage.getItem('sessionId')
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    sessionStorage.setItem('sessionId', sessionId)
  }
  return sessionId
}

export const clearAuthData = () => {
  const sessionId = getSessionId()
  localStorage.removeItem(`user_${sessionId}`)
  localStorage.removeItem(`authToken_${sessionId}`)
  sessionStorage.removeItem('sessionId')
}

export const setAuthData = (user, token) => {
  const sessionId = getSessionId()
  localStorage.setItem(`user_${sessionId}`, JSON.stringify(user))
  localStorage.setItem(`authToken_${sessionId}`, token)
}

export const getCurrentUser = () => {
  const sessionId = getSessionId()
  const userStr = localStorage.getItem(`user_${sessionId}`)
  return userStr ? JSON.parse(userStr) : null
}

export const getAuthToken = () => {
  const sessionId = getSessionId()
  return localStorage.getItem(`authToken_${sessionId}`)
}

export const isAuthenticated = () => {
  const token = getAuthToken()
  const user = getCurrentUser()
  return !!(token && user)
}

export const getUserRole = () => {
  const user = getCurrentUser()
  return user?.role || null
}

// Check if current session is valid (not overwritten by another tab)
export const validateSession = () => {
  const sessionId = getSessionId()
  const user = getCurrentUser()
  const token = getAuthToken()
  
  if (!user || !token) {
    return false
  }
  
  // Check if this session still exists (not cleared by another tab)
  const currentSessionUser = localStorage.getItem(`user_${sessionId}`)
  return currentSessionUser === JSON.stringify(user)
}
