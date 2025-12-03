import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLeads } from '../contexts/LeadsContext'
import { isAuthenticated, validateSession } from '../utils/auth'
import { useSessionMonitor } from '../hooks/useSessionMonitor'

const AuthGuard = ({ children }) => {
  const navigate = useNavigate()
  const { loadDataAfterAuth } = useLeads()
  const hasLoadedData = useRef(false)
  
  // Monitor session across tabs
  useSessionMonitor()

  useEffect(() => {
    // Check if user is authenticated and session is valid
    if (!isAuthenticated() || !validateSession()) {
      navigate('/login', { replace: true })
      return
    }

    // Load data after authentication only once
    if (!hasLoadedData.current) {
      hasLoadedData.current = true
      loadDataAfterAuth()
    }
  }, [navigate, loadDataAfterAuth])

  return children
}

export default AuthGuard
