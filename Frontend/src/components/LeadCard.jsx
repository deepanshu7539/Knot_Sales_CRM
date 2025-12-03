import { useState } from 'react'

const LeadCard = ({ lead, onEdit, onDelete }) => {
  const [showActions, setShowActions] = useState(false)

  const getStatusColor = (status) => {
    const colors = {
      new: 'bg-blue-50 text-blue-700 border border-blue-200',
      contacted: 'bg-amber-50 text-amber-700 border border-amber-200',
      qualified: 'bg-orange-50 text-orange-700 border border-orange-200',
      converted: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
      lost: 'bg-red-50 text-red-700 border border-red-200'
    }
    return colors[status] || 'bg-slate-50 text-slate-700 border border-slate-200'
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString()
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 hover:border-slate-300 transition-colors">
      <div className="p-6">
        {/* Header */}
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-semibold text-slate-900 truncate">{lead.name}</h3>
            <p className="text-sm text-slate-600 truncate">{lead.company || 'No Company'}</p>
          </div>
          <div className="relative ml-3">
            <button
              onClick={() => setShowActions(!showActions)}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
              </svg>
            </button>
            
            {showActions && (
              <div className="absolute right-0 mt-1 w-40 bg-white rounded-lg shadow-lg z-10 border border-slate-200">
                <div className="py-1">
                  <button
                    onClick={() => {
                      onEdit(lead)
                      setShowActions(false)
                    }}
                    className="block w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    Edit Lead
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm('Are you sure you want to delete this lead?')) {
                        onDelete(lead.id)
                      }
                      setShowActions(false)
                    }}
                    className="block w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-slate-50"
                  >
                    Delete Lead
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Contact Info */}
        <div className="space-y-2 mb-4">
          <div className="flex items-center justify-between text-sm text-slate-600">
            <div className="flex items-center flex-1 min-w-0">
              <svg className="w-4 h-4 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <span className="truncate">{lead.email}</span>
            </div>
            <div className="flex items-center space-x-1 ml-2">
              <a
                href={`mailto:${lead.email}`}
                className="p-1.5 text-slate-400 hover:text-blue-600 rounded hover:bg-blue-50 transition-colors"
                title="Send Email"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </a>
              <button
                onClick={() => navigator.clipboard.writeText(lead.email)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded hover:bg-slate-100 transition-colors"
                title="Copy Email"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              </button>
            </div>
          </div>
          {lead.phone && (
            <div className="flex items-center text-sm text-slate-600">
              <svg className="w-4 h-4 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.618 5.618l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              <span className="truncate">{lead.phone}</span>
            </div>
          )}
        </div>

        {/* Status and Source */}
        <div className="flex justify-between items-center mb-4">
          <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${getStatusColor(lead.status)}`}>
            {lead.status.charAt(0).toUpperCase() + lead.status.slice(1)}
          </span>
          <div className="text-right">
            {lead.source && (
              <div className="text-xs text-slate-500">via {lead.source.charAt(0).toUpperCase() + lead.source.slice(1).replace('-', ' ')}</div>
            )}
          </div>
        </div>

        {/* Sales Rep Info */}
        {lead.salesRepName && (
          <div className="text-xs text-slate-500 mb-3">
            Sales Rep: {lead.salesRepName}
          </div>
        )}

        {lead.notes && (
          <div className="text-sm text-slate-600 bg-slate-50 p-3 rounded-lg">
            <div className="font-medium text-slate-700 mb-1">Notes</div>
            <div className="line-clamp-2">{lead.notes}</div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-500">
          Created {formatDate(lead.createdAt)}
          {lead.updatedAt !== lead.createdAt && (
            <span className="ml-2">• Updated {formatDate(lead.updatedAt)}</span>
          )}
        </div>
      </div>
    </div>
  )
}

export default LeadCard
