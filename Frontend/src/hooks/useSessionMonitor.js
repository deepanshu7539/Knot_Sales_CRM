import { useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { validateSession, getCurrentUser } from '../utils/auth'

// Hook to monitor session changes across tabs
export const useSessionMonitor = () => {
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    // Don't run session monitoring on login page
    if (location.pathname === '/login') {
      return
    }

    

    // Check session validity periodically
    const checkSession = () => {
      if (!validateSession()) {
        // Session is invalid, redirect to login
        navigate('/login', { replace: true })
        return
      }
    }

    // Check session on focus (when user switches back to this tab)
    const handleFocus = () => {
      checkSession()
    }

    // Check session every 5 seconds
    const interval = setInterval(checkSession, 5000)

    // Add event listeners
    window.addEventListener('focus', handleFocus)
    window.addEventListener('storage', handleStorageChange)

    // Cleanup
    return () => {
      clearInterval(interval)
      window.removeEventListener('focus', handleFocus)
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [navigate, location.pathname])

  // Handle storage changes (when another tab modifies localStorage)
  const handleStorageChange = (e) => {
    if (e.key && e.key.startsWith('user_') || e.key && e.key.startsWith('authToken_')) {
      // Another tab modified auth data, check if our session is still valid
      setTimeout(() => {
        if (!validateSession()) {
          navigate('/login', { replace: true })
        }
      }, 100)
    }
  }
}
