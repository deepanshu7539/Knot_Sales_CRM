import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCurrentUser, validateSession } from '../utils/auth'

const AdminGuard = ({ children }) => {
  const navigate = useNavigate()
  const [isAdmin, setIsAdmin] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  // Check user role
  useEffect(() => {
    // Validate session first
    if (!validateSession()) {
      navigate('/login', { replace: true })
      return
    }

    const user = getCurrentUser()
    if (!user) {
      navigate('/login', { replace: true })
      return
    }

    setIsAdmin(user.role === 'admin')
    setIsLoading(false)

    if (user.role !== 'admin') {
      // Redirect to appropriate dashboard based on role
      if (user.role === 'sales') {
        navigate('/sales', { replace: true })
      } else {
        navigate('/login', { replace: true })
      }
    }
  }, [navigate])
  
  // Show loading while checking authentication
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <div className="text-gray-600">Checking permissions...</div>
        </div>
      </div>
    )
  }
  
  // Show access denied for non-admin users
  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <div className="text-red-500 text-lg font-semibold mb-2">Access Denied</div>
          <div className="text-gray-600 mb-4">You need admin privileges to access this page.</div>
          <div className="text-sm text-gray-500">Redirecting to your dashboard...</div>
        </div>
      </div>
    )
  }

  return children
}

export default AdminGuard
