import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { LeadsProvider } from './contexts/LeadsContext'
import AuthGuard from './components/AuthGuard'
import AdminGuard from './components/AdminGuard'

// Layout Components
import SalesLayout from './components/SalesLayout'
import AdminLayout from './components/AdminLayout'
import TLLayout from './components/TLLayout'

// Page Components
import Login from './pages/Login'
import SalesDashboard from './pages/SalesDashboard'
import SalesLeads from './pages/SalesLeads'
import SalesPerformance from './pages/SalesPerformance'
import AdminPanel from './pages/AdminPanel'
import AdminLeadsPage from './pages/AdminLeadsPage'
import TeamManagement from './pages/TeamManagement'
import AdminTLPerformance from './pages/AdminTLPerformance'
import TLDashboard from './pages/TLDashboard'
import TLLeads from './pages/TLLeads'
import TLTeamManagement from './pages/TLTeamManagement'
import TLPerformance from './pages/TLPerformance'

// Component Routes (for future use)
import LeadForm from './components/LeadForm'
import LeadCard from './components/LeadCard'

/**
 * Main Routing Configuration
 * This file contains all the routes for the CRM application
 */
export const AppRoutes = () => {
  return (
    <LeadsProvider>
      <Router>
        <Routes>
          {/* Authentication Routes */}
          <Route path="/login" element={<Login />} />
          
          {/* Sales Representative Routes */}
          <Route path="/sales" element={<AuthGuard><SalesLayout /></AuthGuard>}>
            <Route index element={<SalesDashboard />} />
            <Route path="dashboard" element={<SalesDashboard />} />
            <Route path="leads" element={<SalesLeads />} />
            <Route path="performance" element={<SalesPerformance />} />
            <Route path="add-lead" element={<LeadForm />} />
            <Route path="edit-lead/:id" element={<LeadForm />} />
          </Route>
          
          {/* Administrator Routes */}
          <Route path="/admin" element={<AuthGuard><AdminLayout /></AuthGuard>}>
            <Route index element={<AdminGuard><AdminPanel /></AdminGuard>} />
            <Route path="dashboard" element={<AdminGuard><AdminPanel /></AdminGuard>} />
            <Route path="panel" element={<AdminGuard><AdminPanel /></AdminGuard>} />
            <Route path="leads" element={<AdminGuard><AdminLeadsPage /></AdminGuard>} />
            <Route path="team" element={<AdminGuard><TeamManagement /></AdminGuard>} />
            <Route path="tl-performance" element={<AdminGuard><AdminTLPerformance /></AdminGuard>} />
            <Route path="reports" element={<AdminGuard><AdminPanel /></AdminGuard>} />
            <Route path="settings" element={<AdminGuard><AdminPanel /></AdminGuard>} />
            <Route path="analytics" element={<AdminGuard><AdminPanel /></AdminGuard>} />
          </Route>
          
          {/* Team Leader Routes */}
          <Route path="/tl" element={<AuthGuard><TLLayout /></AuthGuard>}>
            <Route index element={<TLDashboard />} />
            <Route path="dashboard" element={<TLDashboard />} />
            <Route path="leads" element={<TLLeads />} />
            <Route path="team" element={<TLTeamManagement />} />
            <Route path="performance" element={<TLPerformance />} />
          </Route>
          
          {/* Component Routes (for testing/development) */}
          <Route path="/components" element={<div className="p-8"><h1 className="text-2xl font-bold mb-4">Component Showcase</h1></div>}>
            <Route path="lead-form" element={<LeadForm />} />
            <Route path="lead-card" element={<LeadCard />} />
          </Route>
          
          {/* Default redirects */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Router>
    </LeadsProvider>
  )
}

/**
 * Route Configuration Object
 * For programmatic route management
 */
export const routeConfig = {
  // Authentication
  login: '/login',
  
  // Sales Routes
  sales: {
    dashboard: '/sales',
    performance: '/sales/performance',
    leads: '/sales/leads',
    addLead: '/sales/add-lead',
    editLead: (id) => `/sales/edit-lead/${id}`,
  },
  
  // Admin Routes
  admin: {
    dashboard: '/admin',
    panel: '/admin/panel',
    team: '/admin/team',
    tlPerformance: '/admin/tl-performance',
    reports: '/admin/reports',
    settings: '/admin/settings',
    leads: '/admin/leads',
    analytics: '/admin/analytics',
  },
  
  // Team Leader Routes
  tl: {
    dashboard: '/tl',
    leads: '/tl/leads',
    team: '/tl/team',
    performance: '/tl/performance',
  },
  
  // Component Routes
  components: {
    leadForm: '/components/lead-form',
    leadCard: '/components/lead-card',
  }
}

/**
 * Navigation Helper Functions
 */
export const navigationHelpers = {
  // Check if current route is active
  isActiveRoute: (currentPath, targetPath) => {
    return currentPath === targetPath || currentPath.startsWith(targetPath + '/')
  },
  
  // Get route based on user role
  getDefaultRoute: (role) => {
    if (role === 'admin') return '/admin'
    if (role === 'tl') return '/tl'
    return '/sales'
  },
  
  // Get breadcrumb data
  getBreadcrumbs: (pathname) => {
    const pathSegments = pathname.split('/').filter(Boolean)
    const breadcrumbs = []
    
    pathSegments.forEach((segment, index) => {
      const path = '/' + pathSegments.slice(0, index + 1).join('/')
      const name = segment.charAt(0).toUpperCase() + segment.slice(1)
      breadcrumbs.push({ name, path })
    })
    
    return breadcrumbs
  }
}

export default AppRoutes
