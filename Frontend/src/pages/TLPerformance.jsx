import { useLeads } from '../contexts/LeadsContext'
import { BarChart, MetricCard } from '../components/ChartComponents'

const TLPerformance = () => {
  const { 
    leads, 
    analytics: apiAnalytics, 
    salesRepPerformance: apiSalesRepPerformance, 
    loading, 
    error,
    refreshAnalytics 
  } = useLeads()
  
  // Ensure leads is an array
  const safeLeads = Array.isArray(leads) ? leads : []
  
  // Get unique sales reps from leads
  const salesReps = [...new Set(safeLeads.map(lead => lead.salesRepName || 'Unknown'))]

  // Use API analytics or calculate from leads
  const apiData = apiAnalytics?.data || apiAnalytics
  const analytics = {
    totalLeads: apiData?.totalLeads || safeLeads.length,
    convertedLeads: apiData?.convertedLeads || safeLeads.filter(lead => lead.status === 'converted').length,
    conversionRate: apiData?.conversionRate || (safeLeads.length > 0 ? (safeLeads.filter(lead => lead.status === 'converted').length / safeLeads.length * 100).toFixed(1) : 0),
    newLeads: apiData?.newLeads || safeLeads.filter(lead => lead.status === 'new').length,
    contactedLeads: apiData?.contactedLeads || safeLeads.filter(lead => lead.status === 'contacted').length
  }

  // Sales rep performance from API or calculated
  let salesRepPerformance = []
  
  if (apiSalesRepPerformance?.data && apiSalesRepPerformance.data.length > 0) {
    salesRepPerformance = apiSalesRepPerformance.data
  } else if (apiSalesRepPerformance && Array.isArray(apiSalesRepPerformance) && apiSalesRepPerformance.length > 0) {
    salesRepPerformance = apiSalesRepPerformance
  } else if (salesReps.length > 0) {
    salesRepPerformance = salesReps.map(rep => {
      const repLeads = safeLeads.filter(lead => lead.salesRepName === rep)
      return {
        name: rep,
        totalLeads: repLeads.length,
        converted: repLeads.filter(lead => lead.status === 'converted').length,
        convertedLeads: repLeads.filter(lead => lead.status === 'converted').length,
        newLeads: repLeads.filter(lead => lead.status === 'new').length,
        conversionRate: repLeads.length > 0 ? (repLeads.filter(lead => lead.status === 'converted').length / repLeads.length * 100).toFixed(1) : 0
      }
    })
  }
  
  const barChartData = salesRepPerformance.length > 0 ? salesRepPerformance.map(rep => ({
    label: rep.name,
    value: parseInt(rep.converted || rep.convertedLeads) || 0
  })) : [{ label: 'No Data', value: 0 }]

  if (loading && safeLeads.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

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
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Team Performance</h1>
        <p className="text-slate-600 mt-1">Track your team's sales performance and achievements</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Team Leads"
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
          title="Conversion Rate"
          value={`${parseFloat(analytics.conversionRate || 0).toFixed(1)}%`}
          icon="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
          color="purple"
        />
        <MetricCard
          title="New Leads"
          value={analytics.newLeads}
          icon="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
          color="blue"
        />
      </div>

      {/* Team Member Performance Chart */}
      <div className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Team Member Performance</h3>
        <BarChart
          title=""
          data={barChartData}
          colors={["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6"]}
        />
      </div>

      {/* Team Member Details Table */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/50">
          <h3 className="text-lg font-semibold text-slate-900">Team Member Details</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Team Member</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Total Leads</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Converted</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">New Leads</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Conversion Rate</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {salesRepPerformance.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-4 py-12 text-center text-slate-500">
                    No team members found
                  </td>
                </tr>
              ) : (
                salesRepPerformance.map((rep, index) => (
                  <tr key={index} className="hover:bg-slate-50">
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-white">
                            {rep.name.split(' ').map(n => n[0]).join('')}
                          </span>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-slate-900">{rep.name}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-900">
                      {rep.totalLeads}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-900">
                      {rep.converted || rep.convertedLeads || 0}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-900">
                      {rep.newLeads || 0}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-900">
                      {rep.conversionRate}%
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default TLPerformance

