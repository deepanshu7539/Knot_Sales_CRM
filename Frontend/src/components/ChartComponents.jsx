import { useState } from 'react'

// Donut Chart Component
export const DonutChart = ({ data, title, colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'] }) => {
  // Validate and sanitize data
  const safeData = Array.isArray(data) ? data.filter(item => 
    item && typeof item.value === 'number' && !isNaN(item.value) && item.value >= 0
  ) : []
  
  const total = safeData.reduce((sum, item) => sum + item.value, 0)
  
  // Show empty state if no valid data
  if (total === 0 || safeData.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900 mb-3">{title}</h3>
        <div className="flex items-center justify-center h-32">
          <div className="text-center text-slate-500">
            <svg className="w-8 h-8 mx-auto mb-2 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <p className="text-sm">No data available</p>
          </div>
        </div>
      </div>
    )
  }
  
  let cumulativePercentage = 0
  
  return (
    <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900 mb-3">{title}</h3>
      <div className="flex items-center justify-center">
        <div className="relative w-32 h-32">
          <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 100 100">
            {safeData.map((item, index) => {
              const percentage = (item.value / total) * 100
              const circumference = 2 * Math.PI * 40 // radius = 40
              const strokeDasharray = `${(percentage / 100) * circumference} ${circumference}`
              const strokeDashoffset = -cumulativePercentage * circumference / 100
              
              cumulativePercentage += percentage
              
              return (
                <circle
                  key={index}
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke={colors[index % colors.length]}
                  strokeWidth="8"
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={isNaN(strokeDashoffset) ? 0 : strokeDashoffset}
                  className="transition-all duration-500 ease-in-out"
                />
              )
            })}
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className="text-lg font-bold text-slate-900">{total}</div>
              <div className="text-xs text-slate-600">Total</div>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-4 space-y-2">
        {safeData.map((item, index) => (
          <div key={index} className="flex items-center justify-between">
            <div className="flex items-center">
              <div 
                className="w-3 h-3 rounded-full mr-3" 
                style={{ backgroundColor: colors[index % colors.length] }}
              ></div>
              <span className="text-sm font-medium text-slate-700">{item.label}</span>
            </div>
            <div className="text-right">
              <div className="text-sm font-semibold text-slate-900">{item.value}</div>
              <div className="text-xs text-slate-500">
                {total > 0 ? ((item.value / total) * 100).toFixed(1) : 0}%
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// Bar Chart Component
export const BarChart = ({ data, title, colors = ['#3B82F6'] }) => {
  // Validate and sanitize data
  const safeData = Array.isArray(data) ? data.filter(item => 
    item && typeof item.value === 'number' && !isNaN(item.value) && item.value >= 0
  ) : []
  
  const maxValue = safeData.length > 0 ? Math.max(...safeData.map(item => item.value)) : 1
  
  return (
    <div className="bg-white rounded-lg border border-slate-200 p-3 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900 mb-3">{title}</h3>
      <div className="space-y-2">
        {safeData.length > 0 ? safeData.map((item, index) => (
          <div key={index} className="flex items-center">
            <div className="w-16 text-xs font-medium text-slate-700 truncate mr-3">
              {item.label}
            </div>
            <div className="flex-1 bg-slate-100 rounded-full h-2 relative overflow-hidden">
              <div 
                className="h-full rounded-full transition-all duration-1000 ease-out"
                style={{
                  width: `${maxValue > 0 ? (item.value / maxValue) * 100 : 0}%`,
                  backgroundColor: colors[index % colors.length]
                }}
              ></div>
            </div>
            <div className="w-8 text-xs font-semibold text-slate-900 text-right ml-3">
              {item.value}
            </div>
          </div>
        )) : (
          <div className="text-center py-4 text-slate-500">
            <svg className="w-8 h-8 mx-auto mb-1 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <p className="text-xs">No data available</p>
          </div>
        )}
      </div>
    </div>
  )
}

// Line Chart Component
export const LineChart = ({ data, title, color = '#3B82F6' }) => {
  const maxValue = Math.max(...data.map(item => item.value))
  const minValue = Math.min(...data.map(item => item.value))
  const range = maxValue - minValue
  
  const points = data.map((item, index) => {
    const x = (index / (data.length - 1)) * 100
    const y = 100 - ((item.value - minValue) / range) * 100
    return `${x},${y}`
  }).join(' ')
  
  return (
    <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900 mb-3">{title}</h3>
      <div className="h-64 relative">
        <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <polyline
            fill="none"
            stroke={color}
            strokeWidth="2"
            points={points}
            className="transition-all duration-1000 ease-out"
          />
          {data.map((item, index) => {
            const x = (index / (data.length - 1)) * 100
            const y = 100 - ((item.value - minValue) / range) * 100
            return (
              <circle
                key={index}
                cx={x}
                cy={y}
                r="2"
                fill={color}
                className="transition-all duration-1000 ease-out"
              />
            )
          })}
        </svg>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <div className="text-sm text-slate-600">Peak</div>
          <div className="text-lg font-semibold text-slate-900">{maxValue}</div>
        </div>
        <div>
          <div className="text-sm text-slate-600">Average</div>
          <div className="text-lg font-semibold text-slate-900">
            {(data.reduce((sum, item) => sum + item.value, 0) / data.length).toFixed(1)}
          </div>
        </div>
      </div>
    </div>
  )
}

// Progress Ring Component
export const ProgressRing = ({ value, max, title, color = '#3B82F6', size = 120 }) => {
  const percentage = (value / max) * 100
  const circumference = 2 * Math.PI * (size / 2 - 10)
  const strokeDasharray = circumference
  const strokeDashoffset = circumference - (percentage / 100) * circumference
  
  return (
    <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm text-center">
      <h3 className="text-lg font-semibold text-slate-900 mb-3">{title}</h3>
      <div className="flex items-center justify-center">
        <div className="relative" style={{ width: size, height: size }}>
          <svg
            className="transform -rotate-90"
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={size / 2 - 10}
              fill="none"
              stroke="#E5E7EB"
              strokeWidth="8"
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={size / 2 - 10}
              fill="none"
              stroke={color}
              strokeWidth="8"
              strokeDasharray={strokeDasharray}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <div>
              <div className="text-2xl font-bold text-slate-900">{value}</div>
              <div className="text-sm text-slate-600">of {max}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Metric Card Component
export const MetricCard = ({ title, value, change, icon, color = 'blue' }) => {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
    purple: 'bg-purple-50 text-purple-600'
  }
  
  return (
    <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm hover:shadow-md transition-all duration-200">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-600">{title}</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
        </div>
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={icon} />
          </svg>
        </div>
      </div>
    </div>
  )
}
