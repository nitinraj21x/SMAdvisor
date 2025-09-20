import { useState, useEffect } from 'react'
import { useAuth } from './contexts/AuthContext'
import MarketExplorer from './components/MarketExplorer'
import CompanyDetails from './components/CompanyDetails'
import StrategiesPanel from './components/StrategiesPanel'
import ProtectedRoute from './components/ProtectedRoute'
import ErrorBoundary from './components/ErrorBoundary'
import { clearExpiredCache, getCacheStats } from './lib/cache'
import { performanceMonitor } from './utils/performance'
import { Company } from './types'

function App(): JSX.Element {
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null)
  const [selectedStrategy, setSelectedStrategy] = useState<string | null>(null)
  const { user, logout } = useAuth()

  // Initialize performance monitoring and cache cleanup
  useEffect(() => {
    // Clear expired cache on app start
    clearExpiredCache()
    
    // Log initial cache stats
    getCacheStats().then(stats => {
      console.log('Initial cache stats:', stats)
    })
    
    // Set up periodic cache cleanup (every 30 minutes)
    const cacheCleanupInterval = setInterval(() => {
      clearExpiredCache()
    }, 30 * 60 * 1000)
    
    // Log memory usage periodically in development
    if (process.env.NODE_ENV === 'development') {
      const memoryInterval = setInterval(() => {
        performanceMonitor.logMemoryUsage('App')
      }, 60000) // Every minute
      
      return () => {
        clearInterval(cacheCleanupInterval)
        clearInterval(memoryInterval)
      }
    }
    
    return () => clearInterval(cacheCleanupInterval)
  }, [])

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-slate-950">
        <header className="bg-slate-900 border-b border-slate-800">
          <div className="container mx-auto px-6 py-4 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">MS</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">MSAdvisor</h1>
                <p className="text-xs text-slate-400">Financial Strategies & Market Analysis</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-slate-300">
                Welcome, {user?.full_name || user?.username}
              </span>
              <button
                onClick={logout}
                className="px-4 py-2 text-sm bg-red-600/90 text-white rounded-lg hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500/50 transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </header>

      <main className="h-[calc(100vh-80px)] flex overflow-hidden">
        {/* Left Panel - Market Explorer */}
        <div className="w-80 bg-slate-900 border-r border-slate-800 overflow-hidden">
          <ErrorBoundary>
            <MarketExplorer 
              selectedCompany={selectedCompany}
              onCompanySelect={setSelectedCompany}
            />
          </ErrorBoundary>
        </div>

        {/* Middle Panel - Company Details */}
        <div className="flex-1 bg-slate-950 overflow-hidden">
          <ErrorBoundary>
            <CompanyDetails 
              selectedCompany={selectedCompany}
              selectedStrategy={selectedStrategy}
            />
          </ErrorBoundary>
        </div>

        {/* Right Panel - Strategies */}
        <div className="w-80 bg-slate-900 border-l border-slate-800 overflow-hidden">
          <ErrorBoundary>
            <StrategiesPanel 
              selectedCompany={selectedCompany}
              selectedStrategy={selectedStrategy}
              onStrategySelect={setSelectedStrategy}
            />
          </ErrorBoundary>
        </div>
      </main>
    </div>
    </ProtectedRoute>
  )
}

export default App