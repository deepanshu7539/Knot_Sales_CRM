import { createContext, useContext, useReducer, useEffect } from 'react'
import apiService from '../services/api'
import { getCurrentUser, getAuthToken, clearAuthData } from '../utils/auth'

const LeadsContext = createContext()

const initialState = {
  leads: [],
  analytics: null,
  salesRepPerformance: [],
  loading: false,
  error: null,
  filters: {
    status: '',
    source: '',
    dateRange: ''
  }
}

const leadsReducer = (state, action) => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload }
    case 'SET_LEADS':
      return { ...state, leads: action.payload, loading: false }
    case 'SET_ANALYTICS':
      return { ...state, analytics: action.payload }
    case 'SET_SALES_REP_PERFORMANCE':
      return { ...state, salesRepPerformance: action.payload }
    case 'ADD_LEAD':
      return { ...state, leads: [...state.leads, action.payload] }
    case 'UPDATE_LEAD':
      return {
        ...state,
        leads: state.leads.map(lead => 
          lead.id === action.payload.id ? action.payload : lead
        )
      }
    case 'DELETE_LEAD':
      return {
        ...state,
        leads: state.leads.filter(lead => lead.id !== action.payload)
      }
    case 'SET_ERROR':
      return { ...state, error: action.payload, loading: false }
    case 'SET_FILTERS':
      return { ...state, filters: { ...state.filters, ...action.payload } }
    case 'CLEAR_ERROR':
      return { ...state, error: null }
    default:
      return state
  }
}

export const LeadsProvider = ({ children }) => {
  const [state, dispatch] = useReducer(leadsReducer, initialState)

  // Load all data from API on mount only if user is authenticated
  useEffect(() => {
    const token = getAuthToken()
    if (token && !state.loading) {
      loadAllData()
    }
  }, []) // Empty dependency array to run only once

  const loadAllData = async () => {
    // Prevent multiple simultaneous calls
    if (state.loading) {
      return
    }
    
    try {
      dispatch({ type: 'SET_LOADING', payload: true })
      dispatch({ type: 'CLEAR_ERROR' })
      
      // Get current user info to determine role
      const user = getCurrentUser()
      const userRole = user?.role || 'sales'
      
      // Load data sequentially to avoid rate limiting
      const leadsResponse = await apiService.getLeads(state.filters)
      
      // Handle different response structures
      const leads = leadsResponse?.data || leadsResponse || []
      dispatch({ type: 'SET_LEADS', payload: leads })
      
      // Small delay between requests
      await new Promise(resolve => setTimeout(resolve, 100))
      
      // Try to load analytics (available for all users)
      try {
        const analytics = await apiService.getAnalytics()
        dispatch({ type: 'SET_ANALYTICS', payload: analytics })
      } catch (analyticsError) {
        // Set empty analytics for sales reps if not available
        dispatch({ type: 'SET_ANALYTICS', payload: { data: [] } })
      }
      
      // Small delay between requests
      await new Promise(resolve => setTimeout(resolve, 100))
      
      // Try to load sales rep performance (available for all users, but filtered by role)
      try {
        const salesRepPerformance = await apiService.getSalesRepPerformance()
        dispatch({ type: 'SET_SALES_REP_PERFORMANCE', payload: salesRepPerformance })
      } catch (performanceError) {
        // Set empty performance for sales reps if not available
        dispatch({ type: 'SET_SALES_REP_PERFORMANCE', payload: { data: [] } })
      }
      
    } catch (error) {
      // Handle token expiration
      if (error.message.includes('Session expired')) {
        clearAuthData()
        window.location.href = '/login'
        return
      }
      dispatch({ type: 'SET_ERROR', payload: error.message })
    }
  }

  const loadLeads = async (filters = {}) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true })
      dispatch({ type: 'CLEAR_ERROR' })
      
      const leads = await apiService.getLeads(filters)
      dispatch({ type: 'SET_LEADS', payload: leads })
      dispatch({ type: 'SET_FILTERS', payload: filters })
    } catch (error) {
      // Handle token expiration
      if (error.message.includes('Session expired')) {
        clearAuthData()
        window.location.href = '/login'
        return
      }
      dispatch({ type: 'SET_ERROR', payload: error.message })
    }
  }

  const addLead = async (leadData) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true })
      dispatch({ type: 'CLEAR_ERROR' })
      
      const response = await apiService.createLead(leadData)
      
      // Handle different response structures
      const newLead = response?.data || response
      
      dispatch({ type: 'ADD_LEAD', payload: newLead })
      dispatch({ type: 'CLEAR_ERROR' }) // Clear any previous errors on success
      
      // Refresh analytics after adding lead (with error handling)
      try {
        const analytics = await apiService.getAnalytics()
        dispatch({ type: 'SET_ANALYTICS', payload: analytics })
      } catch (analyticsError) {
        // Analytics refresh failed, continue without error
      }
      
      return newLead
    } catch (error) {
      // Handle token expiration
      if (error.message.includes('Session expired')) {
        clearAuthData()
        window.location.href = '/login'
        return
      }
      // Set error message - extract from error object
      const errorMessage = error.message || 'Failed to create lead. Please try again.'
      dispatch({ type: 'SET_ERROR', payload: errorMessage })
      throw error
    }
  }

  const updateLead = async (leadData) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true })
      dispatch({ type: 'CLEAR_ERROR' })
      
      const response = await apiService.updateLead(leadData.id, leadData)
      
      // Handle different response structures
      const updatedLead = response?.data || response
      
      dispatch({ type: 'UPDATE_LEAD', payload: updatedLead })
      
      // Refresh analytics after updating lead (with error handling)
      try {
        const analytics = await apiService.getAnalytics()
        dispatch({ type: 'SET_ANALYTICS', payload: analytics })
      } catch (analyticsError) {
        // Analytics refresh failed, continue without error
      }
      
      return updatedLead
    } catch (error) {
      // Handle token expiration
      if (error.message.includes('Session expired')) {
        clearAuthData()
        window.location.href = '/login'
        return
      }
      dispatch({ type: 'SET_ERROR', payload: error.message })
      throw error
    }
  }

  const deleteLead = async (leadId) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true })
      dispatch({ type: 'CLEAR_ERROR' })
      
      await apiService.deleteLead(leadId)
      dispatch({ type: 'DELETE_LEAD', payload: leadId })
      
      // Refresh analytics after deleting lead
      const analytics = await apiService.getAnalytics()
      dispatch({ type: 'SET_ANALYTICS', payload: analytics })
    } catch (error) {
      // Handle token expiration
      if (error.message.includes('Session expired')) {
        clearAuthData()
        window.location.href = '/login'
        return
      }
      dispatch({ type: 'SET_ERROR', payload: error.message })
      throw error
    }
  }

  const setFilters = (filters) => {
    dispatch({ type: 'SET_FILTERS', payload: filters })
    loadLeads({ ...state.filters, ...filters })
  }

  const refreshAnalytics = async () => {
    try {
      const [analytics, salesRepPerformance] = await Promise.all([
        apiService.getAnalytics(),
        apiService.getSalesRepPerformance()
      ])
      
      dispatch({ type: 'SET_ANALYTICS', payload: analytics })
      dispatch({ type: 'SET_SALES_REP_PERFORMANCE', payload: salesRepPerformance })
    } catch (error) {
      // Handle token expiration
      if (error.message.includes('Session expired')) {
        clearAuthData()
        window.location.href = '/login'
        return
      }
      dispatch({ type: 'SET_ERROR', payload: error.message })
    }
  }

  const loadDataAfterAuth = async () => {
    const token = getAuthToken()
    if (token) {
      await loadAllData()
    }
  }

  const clearError = () => {
    dispatch({ type: 'CLEAR_ERROR' })
  }

  const value = {
    ...state,
    loadLeads,
    addLead,
    updateLead,
    deleteLead,
    setFilters,
    refreshAnalytics,
    loadAllData,
    loadDataAfterAuth,
    clearError
  }

  return (
    <LeadsContext.Provider value={value}>
      {children}
    </LeadsContext.Provider>
  )
}

export const useLeads = () => {
  const context = useContext(LeadsContext)
  if (!context) {
    throw new Error('useLeads must be used within a LeadsProvider')
  }
  return context
}
