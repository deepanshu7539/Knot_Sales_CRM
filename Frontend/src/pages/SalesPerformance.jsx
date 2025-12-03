import { useLeads } from '../contexts/LeadsContext'

const SalesPerformance = () => {
  const { leads } = useLeads()
  
  // Ensure leads is an array
  const safeLeads = Array.isArray(leads) ? leads : []
  
  // Get personal leads only
  const personalLeads = safeLeads.filter(lead => lead.salesRep === 'Current User' || !lead.salesRep)
  
  // Calculate performance metrics
  const totalLeads = personalLeads.length
  const convertedLeads = personalLeads.filter(lead => lead.status === 'converted').length
  const conversionRate = totalLeads > 0 ? (convertedLeads / totalLeads * 100).toFixed(1) : 0
  const newLeads = personalLeads.filter(lead => lead.status === 'new').length
  const contactedLeads = personalLeads.filter(lead => lead.status === 'contacted').length
  
  // Monthly performance (last 6 months)
  const monthlyData = Array.from({ length: 6 }, (_, i) => {
    const date = new Date()
    date.setMonth(date.getMonth() - i)
    const month = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    
    const monthLeads = personalLeads.filter(lead => {
      const leadDate = new Date(lead.createdAt)
      return leadDate.getMonth() === date.getMonth() && leadDate.getFullYear() === date.getFullYear()
    })
    
    return {
      month,
      leads: monthLeads.length,
      converted: monthLeads.filter(lead => lead.status === 'converted').length,
      new: monthLeads.filter(lead => lead.status === 'new').length
    }
  }).reverse()

  // Lead source performance
  const sourceData = personalLeads.reduce((acc, lead) => {
    const source = lead.source || 'Unknown'
    if (!acc[source]) {
      acc[source] = { total: 0, converted: 0, new: 0 }
    }
    acc[source].total++
    if (lead.status === 'converted') {
      acc[source].converted++
    }
    if (lead.status === 'new') {
      acc[source].new++
    }
    return acc
  }, {})


  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">My Performance</h1>
        <p className="text-slate-600 mt-1">Track your sales performance and achievements</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 rounded-lg">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-slate-600">Total Leads</p>
              <p className="text-2xl font-semibold text-slate-900">{totalLeads}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200">
          <div className="flex items-center">
            <div className="p-3 bg-emerald-100 rounded-lg">
              <svg className="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-slate-600">Conversion Rate</p>
              <p className="text-2xl font-semibold text-slate-900">{conversionRate}%</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 rounded-lg">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-slate-600">New Leads</p>
              <p className="text-2xl font-semibold text-slate-900">{newLeads}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200">
          <div className="flex items-center">
            <div className="p-3 bg-amber-100 rounded-lg">
              <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-slate-600">Contacted</p>
              <p className="text-2xl font-semibold text-slate-900">{contactedLeads}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Monthly Performance Chart */}
      <div className="bg-white p-6 rounded-xl border border-slate-200">
        <h3 className="text-lg font-semibold text-slate-900 mb-6">Monthly Performance</h3>
        <div className="space-y-4">
          {monthlyData.map((data, index) => (
            <div key={index} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
              <div className="font-medium text-slate-900">{data.month}</div>
              <div className="flex items-center space-x-6 text-sm">
                <div className="text-slate-600">
                  <span className="font-medium">{data.leads}</span> leads
                </div>
                <div className="text-slate-600">
                  <span className="font-medium">{data.converted}</span> converted
                </div>
                <div className="text-slate-600">
                  <span className="font-medium">{data.new}</span> new
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lead Source Performance */}
      <div className="bg-white p-6 rounded-xl border border-slate-200">
        <h3 className="text-lg font-semibold text-slate-900 mb-6">Performance by Source</h3>
        <div className="space-y-4">
          {Object.entries(sourceData).map(([source, data]) => (
            <div key={source} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
              <div className="font-medium text-slate-900 capitalize">{source}</div>
              <div className="flex items-center space-x-6 text-sm">
                <div className="text-slate-600">
                  <span className="font-medium">{data.total}</span> leads
                </div>
                <div className="text-slate-600">
                  <span className="font-medium">{data.converted}</span> converted
                </div>
                <div className="text-slate-600">
                  <span className="font-medium">{data.new}</span> new
                </div>
                <div className="text-slate-600">
                  <span className="font-medium">{((data.converted / data.total) * 100).toFixed(1)}%</span> rate
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white p-6 rounded-xl border border-slate-200">
        <h3 className="text-lg font-semibold text-slate-900 mb-6">Recent Activity</h3>
        <div className="space-y-3">
          {personalLeads.slice(0, 5).map((lead) => (
            <div key={lead.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <div className={`w-2 h-2 rounded-full ${
                  lead.status === 'new' ? 'bg-blue-500' :
                  lead.status === 'contacted' ? 'bg-amber-500' :
                  lead.status === 'qualified' ? 'bg-orange-500' :
                  lead.status === 'converted' ? 'bg-emerald-500' : 'bg-slate-500'
                }`}></div>
                <div>
                  <div className="font-medium text-slate-900">{lead.name}</div>
                  <div className="text-sm text-slate-600">{lead.company}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-medium text-slate-900">{lead.status.charAt(0).toUpperCase() + lead.status.slice(1)}</div>
                <div className="text-xs text-slate-500">{new Date(lead.updatedAt).toLocaleDateString()}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default SalesPerformance
