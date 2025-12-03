import { useState } from 'react'
import { useLeads } from '../contexts/LeadsContext'
import { DonutChart, BarChart, MetricCard } from '../components/ChartComponents'

const AdminPanel = () => {
  const { 
    leads, 
    analytics: apiAnalytics, 
    salesRepPerformance: apiSalesRepPerformance, 
    loading, 
    error,
    setFilters,
    refreshAnalytics 
  } = useLeads()
  
  const [selectedSalesRep, setSelectedSalesRep] = useState('all')
  const [dateRange, setDateRange] = useState('all')

  // Ensure leads is an array
  const safeLeads = Array.isArray(leads) ? leads : []
  
  // Get unique sales reps from leads
  const salesReps = [...new Set(safeLeads.map(lead => lead.salesRepName || 'Unknown'))]

  // Filter leads based on selected criteria
  const filteredLeads = safeLeads.filter(lead => {
    const salesRepMatch = selectedSalesRep === 'all' || lead.salesRepName === selectedSalesRep
    
    // Date filtering logic
    let dateMatch = true
    if (dateRange !== 'all') {
      const leadDate = new Date(lead.createdAt)
      const now = new Date()
      
      switch (dateRange) {
        case 'this-month':
          dateMatch = leadDate.getMonth() === now.getMonth() && leadDate.getFullYear() === now.getFullYear()
          break
        case 'last-month':
          const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1)
          dateMatch = leadDate.getMonth() === lastMonth.getMonth() && leadDate.getFullYear() === lastMonth.getFullYear()
          break
        case 'this-quarter':
          const currentQuarter = Math.floor(now.getMonth() / 3)
          const leadQuarter = Math.floor(leadDate.getMonth() / 3)
          dateMatch = leadQuarter === currentQuarter && leadDate.getFullYear() === now.getFullYear()
          break
        default:
          dateMatch = true
      }
    }
    
    return salesRepMatch && dateMatch
  })

  // Use API analytics or calculate from leads
  const apiData = apiAnalytics?.data || apiAnalytics
  const analytics = {
    totalLeads: apiData?.totalLeads || safeLeads.length,
    convertedLeads: apiData?.convertedLeads || safeLeads.filter(lead => lead.status === 'converted').length,
    conversionRate: apiData?.conversionRate || (safeLeads.length > 0 ? (safeLeads.filter(lead => lead.status === 'converted').length / safeLeads.length * 100).toFixed(1) : 0),
    newLeads: apiData?.newLeads || safeLeads.filter(lead => lead.status === 'new').length,
    contactedLeads: apiData?.contactedLeads || safeLeads.filter(lead => lead.status === 'contacted').length
  }

  // Ensure conversion rate is a valid number
  const validConversionRate = typeof analytics.conversionRate === 'number' 
    ? analytics.conversionRate 
    : parseFloat(analytics.conversionRate) || 0


  // Status distribution from API or calculated
  const statusDistribution = apiAnalytics?.statusDistribution || {
    new: safeLeads.filter(lead => lead.status === 'new').length,
    contacted: safeLeads.filter(lead => lead.status === 'contacted').length,
    qualified: safeLeads.filter(lead => lead.status === 'qualified').length,
    converted: safeLeads.filter(lead => lead.status === 'converted').length,
    lost: safeLeads.filter(lead => lead.status === 'lost').length
  }

  // Sales rep performance from API or calculated
  let salesRepPerformance = []
  
  // Try to get data from API first
  if (apiSalesRepPerformance?.data && apiSalesRepPerformance.data.length > 0) {
    salesRepPerformance = apiSalesRepPerformance.data
  } else if (apiSalesRepPerformance && Array.isArray(apiSalesRepPerformance) && apiSalesRepPerformance.length > 0) {
    salesRepPerformance = apiSalesRepPerformance
  } else if (salesReps.length > 0) {
    // Calculate from leads data
    salesRepPerformance = salesReps.map(rep => {
      const repLeads = safeLeads.filter(lead => lead.salesRepName === rep)
      return {
        name: rep,
        totalLeads: repLeads.length,
        converted: repLeads.filter(lead => lead.status === 'converted').length,
        convertedLeads: repLeads.filter(lead => lead.status === 'converted').length, // Add this for consistency
        newLeads: repLeads.filter(lead => lead.status === 'new').length,
        conversionRate: repLeads.length > 0 ? (repLeads.filter(lead => lead.status === 'converted').length / repLeads.length * 100).toFixed(1) : 0
      }
    })
  } else {
    // Fallback data
    salesRepPerformance = [
      {
        name: 'No Sales Reps',
        totalLeads: 0,
        converted: 0,
        newLeads: 0,
        conversionRate: 0
      }
    ]
  }
  
  // Transform data for BarChart
  const barChartData = salesRepPerformance.length > 0 ? salesRepPerformance.map(rep => ({
    label: rep.name,
    value: parseInt(rep.converted || rep.convertedLeads) || 0
  })) : [
    { label: 'No Data', value: 0 }
  ]


  // Handle filter changes
  const handleSalesRepChange = (rep) => {
    setSelectedSalesRep(rep)
    // Note: setFilters is not used here since we're doing local filtering
    // The filters in LeadsContext are for API calls, but we're filtering locally
  }

  const handleDateRangeChange = (range) => {
    setDateRange(range)
    // Note: setFilters is not used here since we're doing local filtering
    // The filters in LeadsContext are for API calls, but we're filtering locally
  }

  // Show loading state
  if (loading && safeLeads.length === 0) {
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
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-lg p-4 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">Analytics Dashboard</h1>
            <p className="text-slate-300 text-sm">
              Overview of leads and sales performance
            </p>
          </div>
          <div className="hidden lg:flex items-center space-x-3">
            <div className="text-right">
              <div className="text-lg font-bold">{analytics.totalLeads}</div>
              <div className="text-xs text-slate-300">Total Leads</div>
            </div>
            <div className="w-px h-8 bg-slate-600"></div>
            <div className="text-right">
              <div className="text-lg font-bold text-green-400">
                {validConversionRate.toFixed(1)}%
              </div>
              <div className="text-xs text-slate-300">Conversion Rate</div>
            </div>
          </div>
        </div>
      </div>

      {/* Analytics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Leads"
          value={analytics.totalLeads}
          icon="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
          color="blue"
        />
        <MetricCard
          title="Converted Leads"
          value={analytics.convertedLeads}
          icon="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
          color="green"
        />
        <MetricCard
          title="New Leads"
          value={analytics.newLeads}
          icon="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
          color="blue"
        />
        <MetricCard
          title="Contacted"
          value={analytics.contactedLeads}
          icon="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
          color="amber"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Status Distribution Donut Chart */}
        <DonutChart
          title="Lead Status Distribution"
          data={[
            { label: "New", value: statusDistribution.new },
            { label: "Contacted", value: statusDistribution.contacted },
            { label: "Qualified", value: statusDistribution.qualified },
            { label: "Converted", value: statusDistribution.converted },
            { label: "Lost", value: statusDistribution.lost },
          ]}
          colors={["#3B82F6", "#F59E0B", "#F97316", "#10B981", "#EF4444"]}
        />

        {/* Sales Rep Performance Bar Chart */}
        <BarChart
          title="Sales Rep Performance"
          data={barChartData}
          colors={["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6"]}
        />
      </div>

      {/* Filters */}
      <div className="bg-white/80 backdrop-blur-sm p-4 rounded-lg border border-slate-200/60 shadow-sm">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-40">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Sales Representative
            </label>
            <select
              value={selectedSalesRep}
              onChange={(e) => handleSalesRepChange(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm bg-white"
            >
              <option value="all">All Sales Reps</option>
              {salesReps.map((rep) => (
                <option key={rep} value={rep}>
                  {rep}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 min-w-40">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Date Range
            </label>
            <select
              value={dateRange}
              onChange={(e) => handleDateRangeChange(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm bg-white"
            >
              <option value="all">All Time</option>
              <option value="this-month">This Month</option>
              <option value="last-month">Last Month</option>
              <option value="this-quarter">This Quarter</option>
            </select>
          </div>
        </div>
      </div>

      {/* Recent Leads Table */}
      <div className="bg-white/80 backdrop-blur-sm rounded-lg border border-slate-200/60 shadow-sm">
        <div className="px-4 py-3 border-b border-slate-200/60 bg-gradient-to-r from-slate-50 to-slate-100/50">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900">
              Recent Leads
            </h3>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-slate-600">
                Showing {filteredLeads.slice(0, 10).length} of{" "}
                {filteredLeads.length} leads
              </span>
              <button className="px-2 py-1 text-sm font-medium text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors">
                View All
              </button>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200/60">
            <thead className="bg-slate-50/50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Lead
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Company
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Source
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Sales Rep
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Created
                </th>
              </tr>
            </thead>
            <tbody className="bg-white/50 divide-y divide-slate-200/60">
              {filteredLeads.slice(0, 10).map((lead) => (
                <tr
                  key={lead.id}
                  className="hover:bg-slate-50/80 transition-colors duration-150"
                >
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-semibold text-xs mr-2">
                        {lead.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-slate-900">
                          {lead.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {lead.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-900">
                    {lead.company || "N/A"}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                        lead.status === "new"
                          ? "bg-blue-100 text-blue-800"
                          : lead.status === "contacted"
                          ? "bg-amber-100 text-amber-800"
                          : lead.status === "qualified"
                          ? "bg-orange-100 text-orange-800"
                          : lead.status === "converted"
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      <div
                        className={`w-1.5 h-1.5 rounded-full mr-1 ${
                          lead.status === "new"
                            ? "bg-blue-500"
                            : lead.status === "contacted"
                            ? "bg-amber-500"
                            : lead.status === "qualified"
                            ? "bg-orange-500"
                            : lead.status === "converted"
                            ? "bg-green-500"
                            : "bg-red-500"
                        }`}
                      ></div>
                      {lead.status.charAt(0).toUpperCase() +
                        lead.status.slice(1)}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-500">
                    {lead.source
                      ? lead.source.charAt(0).toUpperCase() +
                        lead.source.slice(1).replace("-", " ")
                      : "N/A"}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-5 h-5 bg-slate-200 rounded-full flex items-center justify-center text-xs font-medium text-slate-600 mr-1">
                        {lead.salesRepName
                          ? lead.salesRepName.charAt(0).toUpperCase()
                          : "?"}
                      </div>
                      <span className="text-sm text-slate-900">
                        {lead.salesRepName || "Unassigned"}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-500">
                    {new Date(lead.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AdminPanel
