import React, { useEffect, useCallback } from 'react'
import { X, Maximize2 } from 'lucide-react'
import { Button } from './ui/button'
import EnhancedStockChart from './EnhancedStockChart'
import StrategySelector from './StrategySelector'

function FullscreenChart({ 
  isOpen, 
  onClose, 
  stockData, 
  selectedCompany, 
  availableStrategies, 
  onStrategyToggle, 
  selectedStrategies,
  strategyData = {},
  loadingStrategies = []
}) {
  // Handle escape key press
  const handleEscapeKey = useCallback((event) => {
    if (event.key === 'Escape') {
      onClose()
    }
  }, [onClose])

  // Handle outside click
  const handleBackdropClick = useCallback((event) => {
    if (event.target === event.currentTarget) {
      onClose()
    }
  }, [onClose])

  // Add/remove event listeners
  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleEscapeKey)
      document.body.style.overflow = 'hidden' // Prevent background scrolling
      
      return () => {
        document.removeEventListener('keydown', handleEscapeKey)
        document.body.style.overflow = 'unset'
      }
    }
  }, [isOpen, handleEscapeKey])

  if (!isOpen) return null

  // No strategy data combination needed for clean chart display

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={handleBackdropClick}
    >
      <div 
        className="bg-background rounded-lg shadow-2xl w-full h-full max-w-[98vw] max-h-[98vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center gap-4">
            <div>
              <h2 className="text-xl font-bold">
                {selectedCompany?.ticker} - {selectedCompany?.name}
              </h2>
              <p className="text-sm text-muted-foreground">
                Enhanced Chart Analysis • {selectedCompany?.sector}
              </p>
            </div>
            
            {/* Strategy count indicator */}
            {selectedStrategies.length > 0 && (
              <div className="flex items-center gap-2">
                <div className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium">
                  {selectedStrategies.length} Strategy{selectedStrategies.length !== 1 ? 'ies' : ''} Active
                </div>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0"
              aria-label="Close fullscreen"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 flex min-h-0">
          {/* Strategy Details Sidebar */}
          <div className="w-80 border-r border-border bg-muted/30 p-4 overflow-y-auto">
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Strategy Analysis</h3>
              
              {availableStrategies.map(strategyId => {
                const strategy = strategyData[strategyId]
                const isLoading = loadingStrategies.includes(strategyId)
                const isSelected = selectedStrategies.includes(strategyId)
                
                return (
                  <div key={strategyId} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => onStrategyToggle(strategyId, e.target.checked)}
                          className="rounded"
                        />
                        <span className="font-medium capitalize">
                          {strategyId.replace('_', ' ')}
                        </span>
                      </label>
                      {isLoading && (
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                      )}
                    </div>
                    
                    {isSelected && strategy && !isLoading && (
                      <div className="space-y-2 text-sm">
                        <div>
                          <span className="font-medium">Current Signal: </span>
                          <span className={`px-2 py-1 rounded text-xs ${
                            strategy.current_signal === 'BUY' ? 'bg-green-100 text-green-700' :
                            strategy.current_signal === 'SELL' ? 'bg-red-100 text-red-700' :
                            'bg-gray-100 text-gray-700'
                          }`}>
                            {strategy.current_signal}
                          </span>
                        </div>
                        
                        <div>
                          <span className="font-medium">Description:</span>
                          <p className="text-muted-foreground mt-1">{strategy.description}</p>
                        </div>
                        
                        <div>
                          <span className="font-medium">Formula:</span>
                          <p className="text-muted-foreground mt-1 bg-muted p-2 rounded text-xs">
                            {strategy.formula}
                          </p>
                        </div>
                        
                        {strategy.signals && strategy.signals.length > 0 && (
                          <div>
                            <span className="font-medium">Recent Signals:</span>
                            <div className="mt-1 space-y-1 max-h-32 overflow-y-auto">
                              {strategy.signals.slice(-5).reverse().map((signal, idx) => (
                                <div key={idx} className="flex justify-between text-xs p-1 bg-muted rounded">
                                  <span className={`font-medium ${
                                    signal.signal === 'BUY' ? 'text-green-600' :
                                    signal.signal === 'SELL' ? 'text-red-600' : 'text-gray-600'
                                  }`}>
                                    {signal.signal}
                                  </span>
                                  <span className="text-muted-foreground">{signal.date}</span>
                                  <span>${signal.price.toFixed(2)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Chart Area */}
          <div className="flex-1 p-4 min-h-0">
            <div className="h-full bg-background rounded-lg border border-border">
              {stockData && stockData.length > 0 ? (
                <EnhancedStockChart
                  data={stockData} // Use original stock data without strategy overlays
                  signals={[]} // No strategy signals on the chart
                  strategyType={null} // No strategy coloring
                  title={`${selectedCompany?.ticker} - Price Chart`}
                  isLoading={false}
                  isFullscreen={true}
                />
              ) : (
                <div className="h-full flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-muted-foreground mb-2">No chart data available</div>
                    <p className="text-sm text-muted-foreground">
                      Please select a company to view chart data
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer with additional controls */}
        <div className="border-t border-border p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span>Data points: {stockData?.length || 0}</span>
              {selectedStrategies.length > 0 && (
                <span>
                  Active strategies: {selectedStrategies.join(', ')}
                </span>
              )}
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  // Export functionality could be added here
                  console.log('Export chart data')
                }}
              >
                Export Data
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={onClose}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default FullscreenChart