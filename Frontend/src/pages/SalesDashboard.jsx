import { useState } from 'react'
import { useLeads } from '../contexts/LeadsContext'
import LeadForm from '../components/LeadForm'
import LeadCard from '../components/LeadCard'
import { getCurrentUser } from '../utils/auth'

const SalesDashboard = () => {
  const { 
    leads, 
    analytics, 
    loading, 
    error, 
    addLead, 
    updateLead, 
    deleteLead,
    refreshAnalytics,
    clearError
  } = useLeads()
  
  const [showForm, setShowForm] = useState(false)
  const [editingLead, setEditingLead] = useState(null)
  const [filter, setFilter] = useState('all')

  // Ensure leads is an array
  const safeLeads = Array.isArray(leads) ? leads : []

  // Filter leads by status
  const filteredLeads = safeLeads.filter(lead => {
    if (filter === 'all') return true
    return lead.status === filter
  })

  // Get personal stats (only leads assigned to current user)
  const personalLeads = safeLeads.filter(lead => lead.salesRep === 'Current User' || !lead.salesRep)
  const stats = {
    total: personalLeads.length,
    new: personalLeads.filter(lead => lead.status === 'new').length,
    contacted: personalLeads.filter(lead => lead.status === 'contacted').length,
    qualified: personalLeads.filter(lead => lead.status === 'qualified').length,
    converted: personalLeads.filter(lead => lead.status === 'converted').length
  }

  const handleEdit = (lead) => {
    setEditingLead(lead)
    setShowForm(true)
  }

  const handleFormSubmit = (leadData) => {
    if (editingLead) {
      // Only send the changed fields for updates
      const updateData = {
        id: editingLead.id,
        ...leadData
      }
      updateLead(updateData)
    } else {
      // Get current user info to send correct salesRepId
      const user = getCurrentUser()
      addLead({ ...leadData, salesRepId: user?.id })
    }
    setShowForm(false)
    setEditingLead(null)
  }

  const handleFormCancel = () => {
    setShowForm(false)
    setEditingLead(null)
    // Clear error when form is closed
    if (error) {
      clearError()
    }
  }

  // Show loading state
  if (loading && leads.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  // Show error state
  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="text-red-500 text-lg font-semibold mb-2">Error Loading Data</div>
          <div className="text-gray-600 mb-4">{error}</div>
          <button 
            onClick={refreshAnalytics}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">My Dashboard</h1>
          <p className="text-slate-600 mt-1">Track your leads and performance</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Lead
        </button>
      </div>

      {/* Personal Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="bg-white p-6 rounded-xl border border-slate-200">
          <div className="text-2xl font-semibold text-slate-900">{stats.total}</div>
          <div className="text-sm text-slate-600 mt-1">My Leads</div>
        </div>
        <div className="bg-white p-6 rounded-xl border border-slate-200">
          <div className="text-2xl font-semibold text-blue-600">{stats.new}</div>
          <div className="text-sm text-slate-600 mt-1">New</div>
        </div>
        <div className="bg-white p-6 rounded-xl border border-slate-200">
          <div className="text-2xl font-semibold text-amber-600">{stats.contacted}</div>
          <div className="text-sm text-slate-600 mt-1">Contacted</div>
        </div>
        <div className="bg-white p-6 rounded-xl border border-slate-200">
          <div className="text-2xl font-semibold text-orange-600">{stats.qualified}</div>
          <div className="text-sm text-slate-600 mt-1">Qualified</div>
        </div>
        <div className="bg-white p-6 rounded-xl border border-slate-200">
          <div className="text-2xl font-semibold text-emerald-600">{stats.converted}</div>
          <div className="text-sm text-slate-600 mt-1">Converted</div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white p-6 rounded-xl border border-slate-200">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => setShowForm(true)}
            className="p-4 text-left border border-slate-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-colors"
          >
            <div className="flex items-center mb-2">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
                <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <span className="font-medium text-slate-900">Add New Lead</span>
            </div>
            <p className="text-sm text-slate-600">Create a new lead entry</p>
          </button>
          
          <button
            onClick={() => setFilter('new')}
            className="p-4 text-left border border-slate-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-colors"
          >
            <div className="flex items-center mb-2">
              <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center mr-3">
                <svg className="w-4 h-4 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5-5-5h5v-5a7.5 7.5 0 00-15 0v5" />
                </svg>
              </div>
              <span className="font-medium text-slate-900">Follow Up</span>
            </div>
            <p className="text-sm text-slate-600">Check new leads to contact</p>
          </button>
          
          <button
            onClick={() => setFilter('qualified')}
            className="p-4 text-left border border-slate-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-colors"
          >
            <div className="flex items-center mb-2">
              <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center mr-3">
                <svg className="w-4 h-4 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <span className="font-medium text-slate-900">Close Deals</span>
            </div>
            <p className="text-sm text-slate-600">Review qualified opportunities</p>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200">
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'all', label: 'All My Leads' },
            { key: 'new', label: 'New' },
            { key: 'contacted', label: 'Contacted' },
            { key: 'qualified', label: 'Qualified' },
            { key: 'converted', label: 'Converted' }
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                filter === key 
                  ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* My Leads Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredLeads.map(lead => (
          <LeadCard
            key={lead.id}
            lead={lead}
            onEdit={handleEdit}
            onDelete={deleteLead}
          />
        ))}
      </div>

      {filteredLeads.length === 0 && (
        <div className="text-center py-16">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
          </div>
          <div className="text-slate-500 text-lg font-medium">No leads found</div>
          <div className="text-slate-400 text-sm mt-1">Try adjusting your filters or add a new lead</div>
        </div>
      )}

      {/* Lead Form Modal */}
      {showForm && (
        <LeadForm
          lead={editingLead}
          onSubmit={handleFormSubmit}
          onCancel={handleFormCancel}
          error={error}
        />
      )}
    </div>
  )
}

export default SalesDashboard