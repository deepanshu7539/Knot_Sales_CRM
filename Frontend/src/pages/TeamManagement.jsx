import { useState, useEffect } from 'react'
import { useLeads } from '../contexts/LeadsContext'
import apiService from '../services/api'
import { getCurrentUser } from '../utils/auth'

const TeamManagement = () => {
  const { leads, loading: leadsLoading } = useLeads()
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showIPModal, setShowIPModal] = useState(false)
  const [selectedUser, setSelectedUser] = useState(null)
  const [ipData, setIpData] = useState({
    allowedIPs: [],
    currentLoginIP: null
  })
  const [newIP, setNewIP] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [ipLoading, setIpLoading] = useState(false)
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [roleFilter, setRoleFilter] = useState('all')
  const [sortBy, setSortBy] = useState('name')
  const [sortOrder, setSortOrder] = useState('asc')
  
  const [newMember, setNewMember] = useState({
    name: '',
    email: '',
    password: '',
    role: 'sales',
    teamLeaderId: null,
    isActive: true
  })

  const [editMember, setEditMember] = useState({
    name: '',
    email: '',
    role: 'sales',
    teamLeaderId: null,
    isActive: true
  })
  
  const [teamLeaders, setTeamLeaders] = useState([])


  // Load users on component mount
  useEffect(() => {
    // Check if user is admin or TL before loading users
    const user = getCurrentUser()
    if (user && (user.role === 'admin' || user.role === 'tl')) {
      loadUsers()
      if (user.role === 'admin') {
        loadTeamLeaders()
      }
    } else {
      setLoading(false)
      setError('Access denied. Admin or Team Leader role required to manage team members.')
    }
  }, [])
  
  const loadTeamLeaders = async () => {
    try {
      const response = await apiService.getUsers()
      const tls = (response.data || []).filter(user => user.role === 'tl' && user.isActive)
      setTeamLeaders(tls)
    } catch (err) {
      console.error('Error loading team leaders:', err)
    }
  }

  const loadUsers = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await apiService.getUsers()
      setUsers(response.data || [])
    } catch (err) {
      console.error('Error loading users:', err)
      setError('Failed to load team members')
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (isActive) => {
    return isActive 
      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
      : 'bg-red-50 text-red-700 border border-red-200'
  }

  const getRoleColor = (role) => {
    if (role === 'admin') return 'bg-purple-50 text-purple-700 border border-purple-200'
    if (role === 'tl') return 'bg-indigo-50 text-indigo-700 border border-indigo-200'
    if (role === 'sales') return 'bg-blue-50 text-blue-700 border border-blue-200'
    return 'bg-slate-50 text-slate-700 border border-slate-200'
  }

  const getRoleDisplayName = (role) => {
    const roleMap = {
      'admin': 'Admin',
      'tl': 'Team Leader',
      'sales': 'Sales Rep'
    }
    return roleMap[role] || role
  }

  // Calculate user statistics from leads
  const getUserStats = (userId) => {
    const safeLeads = Array.isArray(leads) ? leads : []
    const userLeads = safeLeads.filter(lead => lead.salesRepId === userId)
    
    return {
      totalLeads: userLeads.length,
      converted: userLeads.filter(lead => lead.status === 'converted').length,
      newLeads: userLeads.filter(lead => lead.status === 'new').length,
      conversionRate: userLeads.length > 0 
        ? ((userLeads.filter(lead => lead.status === 'converted').length / userLeads.length) * 100).toFixed(1)
        : 0
    }
  }

  // Filter and sort users
  const filteredUsers = users
    .filter(user => {
      const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           user.email.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesStatus = statusFilter === 'all' || 
                           (statusFilter === 'active' && user.isActive) ||
                           (statusFilter === 'inactive' && !user.isActive)
      const matchesRole = roleFilter === 'all' || user.role === roleFilter
      
      return matchesSearch && matchesStatus && matchesRole
    })
    .sort((a, b) => {
      let aValue = a[sortBy]
      let bValue = b[sortBy]
      
      if (sortBy === 'createdAt') {
        aValue = new Date(aValue)
        bValue = new Date(bValue)
      }
      
      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1
      } else {
        return aValue < bValue ? 1 : -1
      }
    })

  const handleAddMember = async (e) => {
    e.preventDefault()
    try {
      setLoading(true)
      setError(null) // Clear previous errors
      
      // Only admin can create users
      if (user && user.role !== 'admin') {
        setError('Only administrators can create new users.')
        setLoading(false)
        return
      }
      
      await apiService.createUser(newMember)
      await loadUsers() // Reload users
      
      // Reset form
      setNewMember({
        name: '',
        email: '',
        password: '',
        role: 'sales',
        teamLeaderId: null,
        isActive: true
      })
      setShowAddModal(false)
      setError(null) // Clear any errors on success
    } catch (err) {
      console.error('Error adding user:', err)
      // Extract error message from API response
      const errorMessage = err.message || 'Failed to add team member'
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleEditMember = async (e) => {
    e.preventDefault()
    try {
      setLoading(true)
      await apiService.updateUser(selectedUser.id, editMember)
      await loadUsers() // Reload users
      setShowEditModal(false)
      setSelectedUser(null)
    } catch (err) {
      console.error('Error updating user:', err)
      setError('Failed to update team member')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteMember = async () => {
    try {
      setLoading(true)
      // Only admin can delete users
      if (user && user.role !== 'admin') {
        setError('Only administrators can delete users.')
        setLoading(false)
        setShowDeleteModal(false)
        return
      }
      await apiService.deleteUser(selectedUser.id)
      await loadUsers() // Reload users
      setShowDeleteModal(false)
      setSelectedUser(null)
    } catch (err) {
      console.error('Error deleting user:', err)
      setError('Failed to delete team member')
    } finally {
      setLoading(false)
    }
  }

  const handleEditClick = (user) => {
    setSelectedUser(user)
    setEditMember({
      name: user.name,
      email: user.email,
      role: user.role,
      teamLeaderId: user.teamLeaderId || null,
      isActive: user.isActive
    })
    setShowEditModal(true)
  }

  const handleDeleteClick = (user) => {
    setSelectedUser(user)
    setShowDeleteModal(true)
  }

  const handleIPClick = async (user) => {
    setSelectedUser(user)
    setIpLoading(true)
    setError(null)
    setSuccessMessage('')
    try {
      const response = await apiService.getAllowedIPs(user.id)
      setIpData({
        allowedIPs: response.data.allowedIPs || [],
        currentLoginIP: response.data.currentLoginIP || null
      })
      setShowIPModal(true)
    } catch (err) {
      console.error('Error loading IP data:', err)
      const errorMsg = err.message || 'Failed to load location settings'
      setError(errorMsg)
      // Show error in a toast-like notification
      setTimeout(() => {
        setError(null)
      }, 5000)
    } finally {
      setIpLoading(false)
    }
  }

  const handleAddIP = () => {
    // Clear previous messages
    setError(null)
    setSuccessMessage('')
    
    // Trim whitespace
    const trimmedIP = newIP.trim()
    
    // Check if empty
    if (!trimmedIP) {
      setError('Please enter an IP address')
      return
    }
    
    // Basic IP validation
    const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/
    if (!ipRegex.test(trimmedIP)) {
      setError(`Invalid IP address format: "${trimmedIP}". Please use a valid IPv4 address (e.g., 192.168.1.100)`)
      return
    }
    
    // Check for duplicates
    if (ipData.allowedIPs.includes(trimmedIP)) {
      setError(`Location (IP: "${trimmedIP}") is already in the allowed list`)
      return
    }
    
    // Add IP
    setIpData({
      ...ipData,
      allowedIPs: [...ipData.allowedIPs, trimmedIP]
    })
    setNewIP('')
    setSuccessMessage(`Location (IP: "${trimmedIP}") added successfully`)
    setError(null)
    
    // Clear success message after 3 seconds
    setTimeout(() => {
      setSuccessMessage('')
    }, 3000)
  }

  const handleRemoveIP = (ipToRemove) => {
    setError(null)
    setSuccessMessage('')
    setIpData({
      ...ipData,
      allowedIPs: ipData.allowedIPs.filter(ip => ip !== ipToRemove)
    })
    setSuccessMessage(`Location (IP: "${ipToRemove}") removed`)
    setTimeout(() => {
      setSuccessMessage('')
    }, 2000)
  }

  const handleSaveIPs = async () => {
    try {
      setIpLoading(true)
      setError(null)
      setSuccessMessage('')
      
      const response = await apiService.updateAllowedIPs(selectedUser.id, ipData.allowedIPs)
      
      // Show success message from backend
        const successMsg = response.message || 'Location settings saved successfully'
      setSuccessMessage(successMsg)
      
      // Reload users to get updated data
      await loadUsers()
      
      // Close modal after showing success message
      setTimeout(() => {
        setShowIPModal(false)
        setSelectedUser(null)
        setNewIP('')
        setError(null)
        setSuccessMessage('')
        
        // Show a brief success notification
        const notification = document.createElement('div')
        notification.className = 'fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 flex items-center gap-2'
        notification.innerHTML = `
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
          </svg>
          <span>${successMsg}</span>
        `
        document.body.appendChild(notification)
        setTimeout(() => {
          notification.remove()
        }, 4000)
      }, 1500)
    } catch (err) {
      console.error('Error saving IPs:', err)
        const errorMsg = err.message || 'Failed to save location settings. Please try again.'
      setError(errorMsg)
      setSuccessMessage('')
    } finally {
      setIpLoading(false)
    }
  }

  const handleInputChange = (e, isEdit = false) => {
    const target = isEdit ? editMember : newMember
    const setter = isEdit ? setEditMember : setNewMember
    
    let value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    
    // Convert empty string to null for teamLeaderId
    if (e.target.name === 'teamLeaderId' && value === '') {
      value = null
    }
    
    setter({
      ...target,
      [e.target.name]: value
    })
  }

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(field)
      setSortOrder('asc')
    }
  }

  // Check user role
  const user = getCurrentUser()
  const isAdmin = user && user.role === 'admin'
  const isTL = user && user.role === 'tl'
  const canAccess = isAdmin || isTL

  // Show access denied for non-admin and non-TL users
  if (!canAccess) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <div className="text-red-500 text-lg font-semibold mb-2">Access Denied</div>
          <div className="text-gray-600 mb-4">You need admin privileges to manage team members.</div>
          <div className="text-sm text-gray-500">Contact your administrator for access.</div>
        </div>
      </div>
    )
  }

  // Show loading state
  if (loading && users.length === 0) {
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
          <div className="text-red-500 text-lg font-semibold mb-2">Error Loading Team</div>
          <div className="text-gray-600 mb-4">{error}</div>
          <button 
            onClick={loadUsers}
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
          <h1 className="text-2xl font-semibold text-slate-900">Sales Team</h1>
          <p className="text-slate-600 mt-1">
            Manage your sales team and track performance
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
        >
          <svg
            className="w-4 h-4 mr-2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4v16m8-8H4"
            />
          </svg>
          Add Team Member
        </button>
      </div>

      {/* Team Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
          <div className="text-2xl font-semibold text-slate-900">
            {users.length}
          </div>
          <div className="text-sm text-slate-600 mt-1">Total Team Members</div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
          <div className="text-2xl font-semibold text-emerald-600">
            {users.filter((user) => user.isActive).length}
          </div>
          <div className="text-sm text-slate-600 mt-1">Active Members</div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
          <div className="text-2xl font-semibold text-blue-600">
            {users.reduce((sum, user) => {
              const stats = getUserStats(user.id);
              return sum + stats.totalLeads;
            }, 0)}
          </div>
          <div className="text-sm text-slate-600 mt-1">Total Leads</div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
          <div className="text-2xl font-semibold text-purple-600">
            {users.reduce((sum, user) => {
              const stats = getUserStats(user.id);
              return sum + stats.converted;
            }, 0)}
          </div>
          <div className="text-sm text-slate-600 mt-1">Total Converted</div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg
                  className="h-5 w-5 text-slate-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
              <input
                type="text"
                placeholder="Search team members..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
            >
              <option value="all">All Roles</option>
              <option value="admin">Admin</option>
              <option value="tl">Team Leader</option>
              <option value="sales">Sales Rep</option>
            </select>
          </div>
        </div>
      </div>

      {/* Team Members Table */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/50">
          <h3 className="text-lg font-semibold text-slate-900">Team Members</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th
                  className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider cursor-pointer hover:bg-slate-100"
                  onClick={() => handleSort("name")}
                >
                  <div className="flex items-center">
                    Member
                    {sortBy === "name" && (
                      <svg
                        className={`w-4 h-4 ml-1 ${
                          sortOrder === "asc" ? "rotate-180" : ""
                        }`}
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                  </div>
                </th>
                <th
                  className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider cursor-pointer hover:bg-slate-100"
                  onClick={() => handleSort("role")}
                >
                  <div className="flex items-center">
                    Role
                    {sortBy === "role" && (
                      <svg
                        className={`w-4 h-4 ml-1 ${
                          sortOrder === "asc" ? "rotate-180" : ""
                        }`}
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                  </div>
                </th>
                <th
                  className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider cursor-pointer hover:bg-slate-100"
                  onClick={() => handleSort("isActive")}
                >
                  <div className="flex items-center">
                    Status
                    {sortBy === "isActive" && (
                      <svg
                        className={`w-4 h-4 ml-1 ${
                          sortOrder === "asc" ? "rotate-180" : ""
                        }`}
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                  </div>
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Total Leads
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Converted
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Conversion Rate
                </th>
                  {isAdmin && (
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Location
                    </th>
                  )}
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? "8" : "7"}
                    className="px-4 py-12 text-center text-slate-500"
                  >
                    <div className="flex flex-col items-center">
                      <svg
                        className="w-12 h-12 text-slate-300 mb-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                        />
                      </svg>
                      <p className="text-lg font-medium text-slate-900 mb-1">
                        No team members found
                      </p>
                      <p className="text-slate-500">
                        Get started by adding your first team member
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const stats = getUserStats(user.id);
                  return (
                    <tr key={user.id} className="hover:bg-slate-50">
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
                            <span className="text-sm font-medium text-white">
                              {user.name
                                .split(" ")
                                .map((n) => n[0])
                                .join("")}
                            </span>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-slate-900">
                              {user.name}
                            </div>
                            <div className="text-sm text-slate-500">
                              {user.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-medium ${getRoleColor(
                            user.role
                          )}`}
                        >
                          {getRoleDisplayName(user.role)}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-medium ${getStatusColor(
                            user.isActive
                          )}`}
                        >
                          {user.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-900">
                        {stats.totalLeads}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-900">
                        {stats.converted}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-900">
                        {stats.conversionRate}%
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-600">
                          <div className="flex flex-col gap-1">
                            {user.currentLoginIP && (
                              <span className="text-xs flex items-center gap-1" title="Current Login Location">
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                {user.currentLoginIP}
                              </span>
                            )}
                            {user.allowedIPs && user.allowedIPs.length > 0 ? (
                              <span className="text-xs" title="Allowed Locations">
                                {user.allowedIPs.length} location{user.allowedIPs.length > 1 ? 's' : ''} allowed
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">No restrictions</span>
                            )}
                          </div>
                        </td>
                      )}
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleEditClick(user)}
                            className="text-blue-600 hover:text-blue-900 p-1 rounded hover:bg-blue-50"
                            title="Edit Member"
                          >
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                              />
                            </svg>
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                onClick={() => handleIPClick(user)}
                                className="text-indigo-600 hover:text-indigo-900 p-1 rounded hover:bg-indigo-50"
                                title="Manage Allowed Locations"
                              >
                                <svg
                                  className="w-4 h-4"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                                  />
                                </svg>
                              </button>
                              <button
                                onClick={() => handleDeleteClick(user)}
                                className="text-red-600 hover:text-red-900 p-1 rounded hover:bg-red-50"
                                title="Delete Member"
                              >
                                <svg
                                  className="w-4 h-4"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                  />
                                </svg>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Performance Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Performers */}
        {/* <div className="bg-white p-6 rounded-xl border border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Top Performers</h3>
          <div className="space-y-4">
            {salesReps
              .sort((a, b) => b.converted - a.converted)
              .slice(0, 3)
              .map((rep, index) => (
                <div key={rep.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center">
                      <span className="text-sm font-medium text-slate-600">#{index + 1}</span>
                    </div>
                    <div>
                      <div className="font-medium text-slate-900">{rep.name}</div>
                      <div className="text-sm text-slate-600">{rep.role}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-slate-900">{rep.converted} converted</div>
                    <div className="text-sm text-slate-600">{rep.leads} total leads</div>
                  </div>
                </div>
              ))}
          </div>
        </div> */}

        {/* Recent Activity */}
        {/* <div className="bg-white p-6 rounded-xl border border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Recent Activity</h3>
          <div className="space-y-3">
            <div className="flex items-center space-x-3 p-3 bg-slate-50 rounded-lg">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <div className="flex-1">
                <div className="text-sm font-medium text-slate-900">New team member added</div>
                <div className="text-xs text-slate-600">Mike Davis joined the team</div>
              </div>
              <div className="text-xs text-slate-500">2 days ago</div>
            </div>
            <div className="flex items-center space-x-3 p-3 bg-slate-50 rounded-lg">
              <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
              <div className="flex-1">
                <div className="text-sm font-medium text-slate-900">Performance milestone</div>
                <div className="text-xs text-slate-600">Sarah Johnson converted 6 leads</div>
              </div>
              <div className="text-xs text-slate-500">1 week ago</div>
            </div>
            <div className="flex items-center space-x-3 p-3 bg-slate-50 rounded-lg">
              <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
              <div className="flex-1">
                <div className="text-sm font-medium text-slate-900">Role updated</div>
                <div className="text-xs text-slate-600">John Smith promoted to Senior</div>
              </div>
              <div className="text-xs text-slate-500">2 weeks ago</div>
            </div>
          </div>
        </div> */}
      </div>

      {/* Add Team Member Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          style={{ marginTop: "0px" }}
        >
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50/50">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Add Team Member
                </h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  Create a new team member account
                </p>
              </div>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setError(null); // Clear error when closing modal
                }}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* Form Content */}
            <form
              onSubmit={handleAddMember}
              className="flex-1 overflow-y-auto p-4"
            >
              {/* Error Message in Modal */}
              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center">
                    <svg
                      className="w-4 h-4 text-red-600 mr-2"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <p className="text-sm text-red-800">{error}</p>
                  </div>
                </div>
              )}
              <div className="flex flex-col gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={newMember.name}
                    onChange={(e) => handleInputChange(e, false)}
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                    placeholder="Enter full name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={newMember.email}
                    onChange={(e) => {
                      handleInputChange(e, false);
                      setError(null); // Clear error when user starts typing
                    }}
                    required
                    autoComplete="email"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                    placeholder="member@company.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Password *
                  </label>
                  <input
                    type="password"
                    name="password"
                    value={newMember.password}
                    onChange={(e) => handleInputChange(e, false)}
                    required
                    autoComplete="new-password"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                    placeholder="Enter password"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Role
                  </label>
                  <select
                    name="role"
                    value={newMember.role}
                    onChange={(e) => handleInputChange(e, false)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                  >
                    <option value="sales">Sales Rep</option>
                    <option value="tl">Team Leader</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                {newMember.role === "sales" && isAdmin && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Assign to Team Leader (Optional)
                    </label>
                    <select
                      name="teamLeaderId"
                      value={newMember.teamLeaderId || ""}
                      onChange={(e) => handleInputChange(e, false)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                    >
                      <option value="">No Team Leader</option>
                      {teamLeaders.map((tl) => (
                        <option key={tl.id} value={tl.id}>
                          {tl.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    name="isActive"
                    checked={newMember.isActive}
                    onChange={(e) => handleInputChange(e, false)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-300 rounded"
                  />
                  <label className="ml-2 block text-sm text-slate-700">
                    Active member
                  </label>
                </div>
              </div>
            </form>

            {/* Footer */}
            <div className="flex justify-end space-x-2 p-4 border-t border-slate-200 bg-slate-50/50">
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setError(null); // Clear error when closing modal
                  // Reset form
                  setNewMember({
                    name: "",
                    email: "",
                    password: "",
                    role: "sales",
                    teamLeaderId: null,
                    isActive: true,
                  });
                }}
                className="px-4 py-2 text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg font-medium transition-colors text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                onClick={handleAddMember}
                disabled={loading}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg font-medium transition-colors text-sm shadow-sm"
              >
                {loading ? "Adding..." : "Add Member"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Team Member Modal */}
      {showEditModal && selectedUser && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          style={{ marginTop: "0px" }}
        >
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50/50">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Edit Team Member
                </h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  Update team member information
                </p>
              </div>
              <button
                onClick={() => setShowEditModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* Form Content */}
            <form
              onSubmit={handleEditMember}
              className="flex-1 overflow-y-auto p-4"
            >
              <div className="flex flex-col gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={editMember.name}
                    onChange={(e) => handleInputChange(e, true)}
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                    placeholder="Enter full name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={editMember.email}
                    onChange={(e) => handleInputChange(e, true)}
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                    placeholder="member@company.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Role
                  </label>
                  <select
                    name="role"
                    value={editMember.role}
                    onChange={(e) => handleInputChange(e, true)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                  >
                    <option value="sales">Sales Rep</option>
                    <option value="tl">Team Leader</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                {editMember.role === "sales" && isAdmin && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Assign to Team Leader (Optional)
                    </label>
                    <select
                      name="teamLeaderId"
                      value={editMember.teamLeaderId || ""}
                      onChange={(e) => handleInputChange(e, true)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                    >
                      <option value="">No Team Leader</option>
                      {teamLeaders.map((tl) => (
                        <option key={tl.id} value={tl.id}>
                          {tl.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    name="isActive"
                    checked={editMember.isActive}
                    onChange={(e) => handleInputChange(e, true)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-300 rounded"
                  />
                  <label className="ml-2 block text-sm text-slate-700">
                    Active member
                  </label>
                </div>
              </div>
            </form>

            {/* Footer */}
            <div className="flex justify-end space-x-2 p-4 border-t border-slate-200 bg-slate-50/50">
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="px-4 py-2 text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg font-medium transition-colors text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                onClick={handleEditMember}
                disabled={loading}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg font-medium transition-colors text-sm shadow-sm"
              >
                {loading ? "Updating..." : "Update Member"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedUser && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          style={{ marginTop: "0px" }}
        >
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center mb-4">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mr-4">
                  <svg
                    className="w-6 h-6 text-red-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                    />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    Delete Team Member
                  </h3>
                  <p className="text-sm text-slate-600">
                    This action cannot be undone
                  </p>
                </div>
              </div>

              <div className="mb-6">
                <p className="text-slate-700">
                  Are you sure you want to delete{" "}
                  <strong>{selectedUser.name}</strong>? This will permanently
                  remove them from the team and all associated data.
                </p>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="px-4 py-2 text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg font-medium transition-colors text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteMember}
                  disabled={loading}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-lg font-medium transition-colors text-sm"
                >
                  {loading ? "Deleting..." : "Delete Member"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* IP Management Modal */}
      {showIPModal && selectedUser && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          style={{ marginTop: "0px" }}
        >
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50/50">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Manage Allowed Locations
                </h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  {selectedUser.name} - Control access by location (IP address)
                </p>
              </div>
              <button
                onClick={() => {
                  setShowIPModal(false)
                  setSelectedUser(null)
                  setNewIP('')
                  setError(null)
                }}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4">
              {/* Success Message */}
              {successMessage && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg animate-fade-in">
                  <div className="flex items-center">
                    <svg
                      className="w-4 h-4 text-green-600 mr-2 flex-shrink-0"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <p className="text-sm text-green-800 font-medium">{successMessage}</p>
                  </div>
                </div>
              )}

              {/* Error Message */}
              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg animate-fade-in">
                  <div className="flex items-start">
                    <svg
                      className="w-4 h-4 text-red-600 mr-2 flex-shrink-0 mt-0.5"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <p className="text-sm text-red-800 flex-1">{error}</p>
                  </div>
                </div>
              )}

              {/* Loading State */}
              {ipLoading && (
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                    <p className="text-sm text-blue-800">Loading IP settings...</p>
                  </div>
                </div>
              )}

              {/* Current Login IP */}
              {ipData.currentLoginIP && (
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <div className="text-sm font-medium text-blue-900">
                      Current Login Location
                    </div>
                  </div>
                  <div className="text-sm text-blue-700">
                    {ipData.currentLoginIP || 'Not available'}
                  </div>
                  {ipData.currentLoginIP && (
                    <div className="text-xs text-blue-600 mt-1 font-mono">
                      IP: {ipData.currentLoginIP}
                    </div>
                  )}
                  <div className="text-xs text-blue-600 mt-1">
                    This is the location used for the last successful login
                  </div>
                </div>
              )}

              {/* Info Message */}
              <div className="mb-4 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="text-sm text-slate-700 space-y-1">
                  <div>
                    <strong>Note:</strong> If no locations are set, the user can login from any location. 
                    Once locations (IP addresses) are added, the user can only login from those specific locations.
                  </div>
                  <div className="text-xs text-slate-600 mt-2 pt-2 border-t border-slate-200">
                    <strong>💡 Local Development Tip:</strong> If testing locally, you may need to add <code className="bg-slate-200 px-1 rounded">127.0.0.1</code> or <code className="bg-slate-200 px-1 rounded">::1</code> to allow localhost connections.
                  </div>
                </div>
              </div>

              {/* Add IP Section */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Add Allowed Location (IP Address)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newIP}
                    onChange={(e) => {
                      setNewIP(e.target.value)
                      setError(null)
                      setSuccessMessage('')
                    }}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddIP()
                      }
                    }}
                    placeholder="192.168.1.100"
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleAddIP}
                    disabled={ipLoading}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors text-sm flex items-center gap-1"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Add
                  </button>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Enter a valid IPv4 address (e.g., 192.168.1.100) and press Enter or click Add. The system will automatically detect the location.
                </p>
              </div>

              {/* Allowed IPs List */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Allowed Locations ({ipData.allowedIPs.length})
                </label>
                {ipData.allowedIPs.length === 0 ? (
                  <div className="p-4 text-center text-slate-500 bg-slate-50 rounded-lg border border-slate-200">
                    <p className="text-sm">No location restrictions set</p>
                    <p className="text-xs mt-1">User can login from any location</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {ipData.allowedIPs.map((ip, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-lg"
                      >
                        <div className="flex items-center gap-2">
                          <svg
                            className="w-4 h-4 text-green-600"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                            />
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                            />
                          </svg>
                          <div className="flex flex-col">
                            <span className="text-sm font-mono text-slate-900">{ip}</span>
                            <span className="text-xs text-slate-500">IP Address</span>
                          </div>
                          {ip === ipData.currentLoginIP && (
                            <span className="ml-2 px-2 py-0.5 text-xs bg-blue-100 text-blue-700 rounded">
                              Current
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => handleRemoveIP(ip)}
                          className="text-red-600 hover:text-red-900 p-1 rounded hover:bg-red-50"
                          title="Remove Location"
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end space-x-2 p-4 border-t border-slate-200 bg-slate-50/50">
              <button
                type="button"
                onClick={() => {
                  setShowIPModal(false)
                  setSelectedUser(null)
                  setNewIP('')
                  setError(null)
                  setSuccessMessage('')
                }}
                disabled={ipLoading}
                className="px-4 py-2 text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-medium transition-colors text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveIPs}
                disabled={ipLoading}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors text-sm shadow-sm flex items-center gap-2"
              >
                {ipLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Save Location Settings</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TeamManagement
