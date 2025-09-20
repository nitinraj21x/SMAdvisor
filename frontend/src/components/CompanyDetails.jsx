import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { stockApi } from '../lib/api'
import EnhancedStockChart from './EnhancedStockChart'
import NewsSection from './NewsSection'
import FullscreenChart from './FullscreenChart'
import CompanyDetailsModal from './CompanyDetailsModal'
import { useMultipleStrategies } from '../hooks/useEnhancedStockData'
import { Building2, TrendingUp, TrendingDown, DollarSign, BarChart3, Info, Maximize2, X } from 'lucide-react'

function CompanyDetails({ selectedCompany, selectedStrategy }) {
  const [isFullscreenOpen, setIsFullscreenOpen] = useState(false)
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false)
  const [selectedStrategies, setSelectedStrategies] = useState([])
  const [showStrategyDetails, setShowStrategyDetails] = useState(false)
  
  // Available strategies for multi-selection
  const availableStrategies = ['swing_trading', 'trend_following', 'mean_reversion']
  const { data: stockData, isLoading: stockLoading } = useQuery({
    queryKey: ['stockData', selectedCompany?.ticker],
    queryFn: () => stockApi.getStockData(selectedCompany.ticker),
    enabled: !!selectedCompany
  })

  const { data: strategyData, isLoading: strategyLoading } = useQuery({
    queryKey: ['strategy', selectedStrategy, selectedCompany?.ticker],
    queryFn: () => stockApi.getStrategySignals(selectedStrategy, selectedCompany.ticker),
    enabled: !!selectedStrategy && !!selectedCompany
  })

  // Multi-strategy data for fullscreen mode
  const { 
    data: multiStrategyData = {}, 
    isLoading: multiStrategyLoading 
  } = useMultipleStrategies(
    selectedCompany?.ticker, 
    selectedStrategies,
    { enabled: selectedStrategies.length > 0 && !!selectedCompany }
  )

  // Handle strategy toggle for fullscreen mode
  const handleStrategyToggle = (strategyId, enabled) => {
    setSelectedStrategies(prev => 
      enabled 
        ? [...prev, strategyId]
        : prev.filter(id => id !== strategyId)
    )
  }

  // Get loading strategies
  const loadingStrategies = selectedStrategies.filter(id => 
    multiStrategyLoading || !multiStrategyData[id]
  )

  if (!selectedCompany) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <Building2 className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium text-muted-foreground mb-2">
            Select a Company
          </h3>
          <p className="text-sm text-muted-foreground max-w-md">
            Choose a company from the market explorer to view detailed information, charts, and strategy analysis
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Modern Header */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 border-b border-slate-700 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-lg">{selectedCompany.ticker.charAt(0)}</span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">{selectedCompany.ticker}</h1>
              <h2 className="text-slate-300">{selectedCompany.name}</h2>
              <p className="text-xs text-slate-400 bg-slate-800 px-2 py-1 rounded-full inline-block mt-1">
                {selectedCompany.sector}
              </p>
            </div>
          </div>
          {selectedStrategy && strategyData && (
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 border border-slate-700">
              <div className="text-xs text-slate-400 mb-1">Active Strategy</div>
              <div className="text-sm font-medium text-white capitalize mb-2">
                {selectedStrategy.replace('_', ' ')}
              </div>
              <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                strategyData.current_signal === 'BUY' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                strategyData.current_signal === 'SELL' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                'bg-slate-500/20 text-slate-400 border border-slate-500/30'
              }`}>
                {strategyData.current_signal === 'BUY' ? <TrendingUp className="h-3 w-3" /> :
                 strategyData.current_signal === 'SELL' ? <TrendingDown className="h-3 w-3" /> :
                 <BarChart3 className="h-3 w-3" />}
                {strategyData.current_signal}
              </div>
            </div>
          )}
        </div>

        {/* Modern Metrics Grid */}
        {stockData && (
          <div className="grid grid-cols-5 gap-2 mt-4">
            {(() => {
              const latestData = stockData.data[stockData.data.length - 1]
              const previousData = stockData.data[stockData.data.length - 2]
              const change = latestData.close - previousData.close
              const changePercent = (change / previousData.close) * 100
              
              return (
                <>
                  <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-2 border border-slate-700">
                    <div className="flex items-center gap-2 mb-1">
                      <DollarSign className="h-3 w-3 text-slate-400" />
                      <div className="text-xs text-slate-400">Current Price</div>
                    </div>
                    <div className="text-lg font-bold text-white">${latestData.close.toFixed(2)}</div>
                  </div>
                  
                  <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 border border-slate-700">
                    <div className="flex items-center gap-2 mb-2">
                      {change >= 0 ? 
                        <TrendingUp className="h-4 w-4 text-emerald-400" /> : 
                        <TrendingDown className="h-4 w-4 text-red-400" />
                      }
                      <div className="text-xs text-slate-400">Daily Change</div>
                    </div>
                    <div className={`text-xl font-bold ${change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {change >= 0 ? '+' : ''}{change.toFixed(2)}
                    </div>
                  </div>
                  
                  <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 border border-slate-700">
                    <div className="flex items-center gap-2 mb-2">
                      <BarChart3 className="h-4 w-4 text-slate-400" />
                      <div className="text-xs text-slate-400">Change %</div>
                    </div>
                    <div className={`text-xl font-bold ${changePercent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {changePercent >= 0 ? '+' : ''}{changePercent.toFixed(2)}%
                    </div>
                  </div>
                  
                  <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 border border-slate-700">
                    <div className="flex items-center gap-2 mb-2">
                      <BarChart3 className="h-4 w-4 text-slate-400" />
                      <div className="text-xs text-slate-400">Volume</div>
                    </div>
                    <div className="text-xl font-bold text-white">{(latestData.volume / 1000000).toFixed(1)}M</div>
                  </div>
                  
                  <div 
                    className="bg-gradient-to-br from-blue-500/20 to-purple-600/20 backdrop-blur-sm rounded-xl p-2 border border-blue-500/30 cursor-pointer hover:from-blue-500/30 hover:to-purple-600/30 transition-all duration-200" 
                    onClick={() => setIsDetailsModalOpen(true)}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Info className="h-3 w-3 text-blue-400" />
                      <div className="text-xs text-slate-400">More Details</div>
                    </div>
                    <div className="text-sm font-bold text-blue-400">View All</div>
                  </div>
                </>
              )
            })()}
          </div>
        )}
      </div>

      {/* Modern Main Content */}
      <div className="flex-1 p-6 overflow-hidden">
        <div className={`${selectedStrategy && strategyData ? 'h-[300px]' : 'h-[400px]'} grid grid-cols-1 xl:grid-cols-3 gap-6 chartBox`}>
          {/* Chart Section */}
          <div className="xl:col-span-2 h-full mb-10">
            <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700 h-full overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b border-slate-700">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
                  <h3 className="text-white font-medium">Price Chart</h3>
                  {selectedStrategy && (
                    <span className="text-xs text-slate-400 bg-slate-800 px-2 py-1 rounded-full">
                      {selectedStrategy.replace('_', ' ')}
                    </span>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsFullscreenOpen(true)}
                  className="h-8 w-8 p-0 text-slate-400 hover:text-white hover:bg-slate-800"
                  disabled={!stockData}
                >
                  <Maximize2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="overflow-hidden">
                {stockLoading ? (
                  <div className="h-full flex items-center justify-center">
                    <div className="text-center">
                      <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                      <p className="text-sm text-slate-400">Loading chart data...</p>
                    </div>
                  </div>
                ) : stockData ? (
                  <EnhancedStockChart 
                    data={stockData.data} 
                    signals={strategyData?.signals || []}
                    strategyType={selectedStrategy}
                    title={`${selectedCompany.ticker} - ${selectedCompany.name}`}
                    isLoading={strategyLoading}
                    onFullscreenToggle={() => setIsFullscreenOpen(true)}
                  />
                ) : (
                  <div className="h-full flex items-center justify-center">
                    <div className="text-center">
                      <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mb-3">
                        <TrendingDown className="h-6 w-6 text-red-400" />
                      </div>
                      <p className="text-red-400 font-medium">Error loading chart data</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* News/Strategy Section */}
          <div className="xl:col-span-1 h-full">
            <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700 h-full overflow-hidden">
              <div className="flex border-b border-slate-700">
                <button 
                  onClick={() => setShowStrategyDetails(false)}
                  className={`flex-1 p-3 text-sm font-medium transition-colors ${
                    !showStrategyDetails ? 'text-white bg-slate-800/50' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  News
                </button>
                {selectedStrategy && strategyData && (
                  <button 
                    onClick={() => setShowStrategyDetails(true)}
                    className={`flex-1 p-3 text-sm font-medium transition-colors ${
                      showStrategyDetails ? 'text-white bg-slate-800/50' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Strategy
                  </button>
                )}
              </div>
              {showStrategyDetails && selectedStrategy && strategyData ? (
                <div className="p-4 space-y-4 overflow-y-auto">
                  <div>
                    <h4 className="font-medium mb-2 text-sm text-slate-300">Description</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">{strategyData.description}</p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2 text-sm text-slate-300">Formula</h4>
                    <div className="bg-slate-950/50 border border-slate-700 rounded-xl p-2">
                      <code className="text-xs text-slate-300 font-mono">
                        {strategyData.formula}
                      </code>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2 text-sm text-slate-300">Recent Signals</h4>
                    <div className="space-y-2">
                      {(() => {
                        const recentSignals = strategyData.signals.slice(-5)
                        const buyCount = recentSignals.filter(s => s.signal === 'BUY').length
                        const sellCount = recentSignals.filter(s => s.signal === 'SELL').length
                        const holdCount = recentSignals.filter(s => s.signal === 'HOLD').length
                        
                        return (
                          <>
                            <div className="flex items-center justify-between p-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                              <span className="text-xs text-slate-300">Buy</span>
                              <span className="text-sm font-bold text-emerald-400">{buyCount}</span>
                            </div>
                            <div className="flex items-center justify-between p-2 bg-red-500/10 rounded-lg border border-red-500/20">
                              <span className="text-xs text-slate-300">Sell</span>
                              <span className="text-sm font-bold text-red-400">{sellCount}</span>
                            </div>
                            <div className="flex items-center justify-between p-2 bg-slate-500/10 rounded-lg border border-slate-500/20">
                              <span className="text-xs text-slate-300">Hold</span>
                              <span className="text-sm font-bold text-slate-400">{holdCount}</span>
                            </div>
                          </>
                        )
                      })()} 
                    </div>
                  </div>
                </div>
              ) : (
                <NewsSection 
                  ticker={selectedCompany.ticker}
                  maxArticles={8}
                  className="h-full"
                />
              )}
            </div>
          </div>
        </div>
      </div>



      {/* Fullscreen Chart Modal */}
      <FullscreenChart
        isOpen={isFullscreenOpen}
        onClose={() => setIsFullscreenOpen(false)}
        stockData={stockData?.data || []}
        selectedCompany={selectedCompany}
        availableStrategies={availableStrategies}
        onStrategyToggle={handleStrategyToggle}
        selectedStrategies={selectedStrategies}
        strategyData={multiStrategyData}
        loadingStrategies={loadingStrategies}
      />

      {/* Company Details Modal */}
      <CompanyDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        ticker={selectedCompany?.ticker}
      />
    </div>
  )
}

export default CompanyDetails