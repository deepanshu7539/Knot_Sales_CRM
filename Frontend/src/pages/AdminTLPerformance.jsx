import { useState, useEffect } from 'react'
import apiService from '../services/api'
import { BarChart, MetricCard } from '../components/ChartComponents'

const AdminTLPerformance = () => {
  const [teamLeaderPerformance, setTeamLeaderPerformance] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Load Team Leader performance
  useEffect(() => {
    const loadTLPerformance = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await apiService.getTeamLeaderPerformance()
        setTeamLeaderPerformance(response.data || [])
      } catch (err) {
        console.error('Error loading Team Leader performance:', err)
        setError('Failed to load Team Leader performance data')
        setTeamLeaderPerformance([])
      } finally {
        setLoading(false)
      }
    }
    
    loadTLPerformance()
  }, [])

  // Calculate summary statistics
  const summaryStats = {
    totalTLs: teamLeaderPerformance.length,
    totalSalesReps: teamLeaderPerformance.reduce((sum, tl) => sum + (parseInt(tl.totalSalesReps) || 0), 0),
    totalLeads: teamLeaderPerformance.reduce((sum, tl) => sum + (parseInt(tl.totalLeads) || 0), 0),
    totalConverted: teamLeaderPerformance.reduce((sum, tl) => sum + (parseInt(tl.convertedLeads) || 0), 0),
    totalNewLeads: teamLeaderPerformance.reduce((sum, tl) => sum + (parseInt(tl.newLeads) || 0), 0),
    avgConversionRate: teamLeaderPerformance.length > 0
      ? (teamLeaderPerformance.reduce((sum, tl) => sum + (parseFloat(tl.conversionRate) || 0), 0) / teamLeaderPerformance.length).toFixed(1)
      : 0
  }

  // Show loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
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
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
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
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg p-4 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold mb-1">Team Leader Performance</h1>
            <p className="text-purple-100 text-xs">
              Comprehensive overview of all Team Leaders and their team performance
            </p>
          </div>
          <div className="hidden lg:flex items-center space-x-4">
            <div className="text-right">
              <div className="text-xl font-bold">{summaryStats.totalTLs}</div>
              <div className="text-xs text-purple-100">Team Leaders</div>
            </div>
            <div className="w-px h-8 bg-purple-400/50"></div>
            <div className="text-right">
              <div className="text-xl font-bold">{summaryStats.avgConversionRate}%</div>
              <div className="text-xs text-purple-100">Avg Conversion</div>
            </div>
          </div>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
        <MetricCard
          title="Team Leaders"
          value={summaryStats.totalTLs}
          icon="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
          color="purple"
        />
        <MetricCard
          title="Sales Reps"
          value={summaryStats.totalSalesReps}
          icon="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
          color="blue"
        />
        <MetricCard
          title="Total Leads"
          value={summaryStats.totalLeads}
          icon="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
          color="indigo"
        />
        <MetricCard
          title="Converted"
          value={summaryStats.totalConverted}
          icon="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
          color="green"
        />
        <MetricCard
          title="Avg Conversion"
          value={`${summaryStats.avgConversionRate}%`}
          icon="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
          color="pink"
        />
      </div>

      {/* Performance Chart */}
      {teamLeaderPerformance.length > 0 && (
        <div className="bg-white/80 backdrop-blur-sm rounded-lg border border-slate-200/60 shadow-sm p-4">
          <h3 className="text-base font-semibold text-slate-900 mb-3">Team Leader Performance Overview</h3>
          <BarChart
            title=""
            data={teamLeaderPerformance.map(tl => ({
              label: tl.name,
              value: parseInt(tl.convertedLeads) || 0
            }))}
            colors={["#8B5CF6", "#EC4899", "#F59E0B", "#10B981", "#3B82F6", "#F97316", "#6366F1", "#14B8A6"]}
          />
        </div>
      )}

      {/* Team Leader Performance Table */}
      <div className="bg-white/80 backdrop-blur-sm rounded-lg border border-slate-200/60 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200/60 bg-gradient-to-r from-purple-50 to-pink-50/50">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">Team Leader Details</h3>
            <span className="text-xs text-slate-600">
              {teamLeaderPerformance.length} Team Leader{teamLeaderPerformance.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
        
        {teamLeaderPerformance.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <svg className="w-16 h-16 text-slate-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <p className="text-lg font-medium text-slate-900 mb-1">No Team Leaders Found</p>
              <p className="text-slate-500">Team Leader performance data will appear here once Team Leaders are assigned to sales reps.</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200/60">
              <thead className="bg-slate-50/50">
                <tr>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Team Leader
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Sales Reps
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Total Leads
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    New Leads
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Converted
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Conversion Rate
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white/50 divide-y divide-slate-200/60">
                {teamLeaderPerformance.map((tl) => {
                  const conversionRate = tl.conversionRate ? parseFloat(tl.conversionRate) : 0
                  return (
                    <tr key={tl.id} className="hover:bg-purple-50/50 transition-colors duration-150">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-600 rounded-full flex items-center justify-center text-white font-semibold text-sm mr-3 shadow-lg">
                            {tl.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-slate-900">{tl.name}</div>
                            <div className="text-xs text-slate-500">Team Leader</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center">
                          <svg className="w-3.5 h-3.5 text-slate-400 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                          </svg>
                          <span className="text-sm font-medium text-slate-900">{tl.totalSalesReps || 0}</span>
                          <span className="ml-1 text-xs text-slate-500">reps</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-sm font-semibold text-slate-900">{tl.totalLeads || 0}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mr-1.5"></div>
                          <span className="text-sm text-blue-600 font-medium">{tl.newLeads || 0}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1.5"></div>
                          <span className="text-sm font-semibold text-green-600">{tl.convertedLeads || 0}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-1 min-w-[90px]">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm font-semibold text-slate-900">
                                {conversionRate.toFixed(1)}%
                              </span>
                            </div>
                            <div className="w-full bg-slate-200 rounded-full h-2">
                              <div
                                className={`h-2 rounded-full transition-all duration-300 ${
                                  conversionRate >= 50
                                    ? 'bg-gradient-to-r from-green-500 to-emerald-500'
                                    : conversionRate >= 30
                                    ? 'bg-gradient-to-r from-blue-500 to-indigo-500'
                                    : conversionRate >= 15
                                    ? 'bg-gradient-to-r from-yellow-500 to-orange-500'
                                    : 'bg-gradient-to-r from-red-500 to-pink-500'
                                }`}
                                style={{ width: `${Math.min(conversionRate, 100)}%` }}
                              ></div>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminTLPerformance

