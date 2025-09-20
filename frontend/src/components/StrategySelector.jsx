import React from 'react'
import { Activity, TrendingUp, Target, Zap, BarChart3, DollarSign, TrendingUp as Growth } from 'lucide-react'
import { Button } from './ui/button'

// Strategy configurations with icons and colors
const strategyConfigs = {
  swing_trading: {
    id: 'swing_trading',
    name: 'Swing Trading',
    description: 'Medium-term trades (days–weeks), blending momentum + reversal.',
    formula: 'Buy: RSI < 30 and MACD bullish crossover. Sell: RSI > 70 or MACD bearish crossover.',
    tooltip: 'Captures price swings over several days to weeks. Uses RSI to identify oversold/overbought conditions and MACD for momentum confirmation.',
    icon: Activity,
    active: true,
    riskLevel: 'Medium',
    timeframe: '3-15 days',
    color: '#8b5cf6'
  },
  trend_following: {
    id: 'trend_following',
    name: 'Trend Following',
    description: 'Capture long-lasting trends using moving averages.',
    formula: 'Buy: 20-day EMA > 50-day EMA. Sell: 20-day EMA < 50-day EMA.',
    tooltip: 'Follows the market trend using exponential moving averages. Best for trending markets with clear direction.',
    icon: TrendingUp,
    active: true,
    riskLevel: 'Low',
    timeframe: '2-8 weeks',
    color: '#06b6d4'
  },
  mean_reversion: {
    id: 'mean_reversion',
    name: 'Mean Reversion',
    description: 'Price reverts back to average after extreme deviations.',
    formula: 'Buy: Price < Lower Bollinger Band (20, 2σ). Sell: Price > Upper Bollinger Band (20, 2σ).',
    tooltip: 'Assumes prices will return to their average after extreme moves. Uses Bollinger Bands to identify overbought/oversold conditions.',
    icon: Target,
    active: true,
    riskLevel: 'Medium',
    timeframe: '1-5 days',
    color: '#f59e0b'
  },
  breakouts: {
    id: 'breakouts',
    name: 'Breakouts',
    description: 'Trade strong upward/downward moves after consolidation.',
    formula: 'Buy: Price closes above 20-day high. Sell: Price falls below 20-day low.',
    tooltip: 'Identifies when price breaks out of consolidation patterns. Captures momentum from significant price movements.',
    icon: Zap,
    active: false,
    riskLevel: 'High',
    timeframe: '1-3 days',
    color: '#ef4444'
  },
  pairs_trading: {
    id: 'pairs_trading',
    name: 'Pairs Trading',
    description: 'Exploit temporary divergence between correlated assets.',
    formula: 'Compute spread = StockA – β×StockB. If spread > +2σ → Short A, Long B.',
    tooltip: 'Statistical arbitrage strategy that trades the relative performance of two correlated stocks.',
    icon: BarChart3,
    active: false,
    riskLevel: 'Medium',
    timeframe: '1-4 weeks',
    color: '#10b981'
  },
  value_investing: {
    id: 'value_investing',
    name: 'Value Investing',
    description: 'Buy undervalued companies based on fundamentals.',
    formula: 'Select stocks where P/E < sector average AND P/B < 1.5.',
    tooltip: 'Long-term strategy focusing on undervalued companies with strong fundamentals. Requires patience and fundamental analysis.',
    icon: DollarSign,
    active: false,
    riskLevel: 'Low',
    timeframe: '6-24 months',
    color: '#6366f1'
  },
  growth_investing: {
    id: 'growth_investing',
    name: 'Growth Investing',
    description: 'Buy companies with strong revenue & EPS growth.',
    formula: 'Select stocks where Revenue Growth YoY > 15% AND EPS Growth YoY > 10%.',
    tooltip: 'Focuses on companies with above-average growth rates. Suitable for investors seeking capital appreciation.',
    icon: Growth,
    active: false,
    riskLevel: 'Medium',
    timeframe: '3-12 months',
    color: '#f59e0b'
  }
}

function StrategySelector({ 
  availableStrategies = [], 
  selectedStrategies = [], 
  onStrategyToggle, 
  loadingStrategies = [], 
  ticker,
  strategyData = {}
}) {
  // Get strategy configurations, prioritizing available strategies
  const strategies = availableStrategies.length > 0 
    ? availableStrategies.map(id => strategyConfigs[id]).filter(Boolean)
    : Object.values(strategyConfigs).filter(s => s.active)

  const handleStrategyToggle = (strategyId) => {
    const isSelected = selectedStrategies.includes(strategyId)
    onStrategyToggle(strategyId, !isSelected)
  }

  const getSignalColor = (signal) => {
    switch (signal) {
      case 'BUY':
        return 'text-green-600 bg-green-50 border-green-200'
      case 'SELL':
        return 'text-red-600 bg-red-50 border-red-200'
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200'
    }
  }

  const getSignalIcon = (signal) => {
    switch (signal) {
      case 'BUY':
        return '↗'
      case 'SELL':
        return '↘'
      default:
        return '→'
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold mb-2">Strategy Selection</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Select multiple strategies to overlay on the chart for {ticker}
        </p>
      </div>

      {/* Active Strategies */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-muted-foreground">Available Strategies</h4>
        
        {strategies.map((strategy) => {
          const isSelected = selectedStrategies.includes(strategy.id)
          const isLoading = loadingStrategies.includes(strategy.id)
          const data = strategyData[strategy.id]
          const IconComponent = strategy.icon

          return (
            <div
              key={strategy.id}
              className={`border rounded-lg p-3 transition-all ${
                isSelected 
                  ? 'border-primary bg-primary/5' 
                  : 'border-border hover:border-primary/50'
              }`}
            >
              <div className="flex items-start gap-3">
                {/* Checkbox */}
                <div className="flex items-center pt-1">
                  <input
                    type="checkbox"
                    id={strategy.id}
                    checked={isSelected}
                    onChange={() => handleStrategyToggle(strategy.id)}
                    disabled={isLoading}
                    className="h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded"
                  />
                </div>

                {/* Strategy Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <IconComponent className="h-4 w-4" style={{ color: strategy.color }} />
                    <label 
                      htmlFor={strategy.id}
                      className="font-medium text-sm cursor-pointer"
                    >
                      {strategy.name}
                    </label>
                    
                    {/* Risk Level Badge */}
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      strategy.riskLevel === 'Low' ? 'bg-green-100 text-green-700' :
                      strategy.riskLevel === 'Medium' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      {strategy.riskLevel}
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground mb-2">
                    {strategy.description}
                  </p>

                  <div className="text-xs text-muted-foreground">
                    <span className="font-medium">Timeframe:</span> {strategy.timeframe}
                  </div>

                  {/* Current Signal (if selected and data available) */}
                  {isSelected && data && !isLoading && (
                    <div className="mt-2">
                      {data.current_signal ? (
                        <div className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-xs font-medium ${getSignalColor(data.current_signal)}`}>
                          <span>{getSignalIcon(data.current_signal)}</span>
                          <span>Current: {data.current_signal}</span>
                        </div>
                      ) : (
                        <div className="text-xs text-muted-foreground">No current signal</div>
                      )}
                    </div>
                  )}

                  {/* Loading State */}
                  {isLoading && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary"></div>
                      <span className="text-xs text-muted-foreground">Loading strategy data...</span>
                    </div>
                  )}

                  {/* Error State */}
                  {isSelected && data?.error && !isLoading && (
                    <div className="mt-2 text-xs text-red-600">
                      Error: {data.error}
                    </div>
                  )}
                </div>
              </div>

              {/* Strategy Formula (expandable) */}
              {isSelected && (
                <div className="mt-3 pt-3 border-t border-border">
                  <div className="text-xs">
                    <div className="font-medium text-muted-foreground mb-1">Formula:</div>
                    <div className="text-muted-foreground bg-muted p-2 rounded text-xs">
                      {strategy.formula}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Strategy Performance Summary */}
      {selectedStrategies.length > 0 && (
        <div className="border-t pt-4">
          <h4 className="text-sm font-medium mb-3">Selected Strategies Summary</h4>
          <div className="space-y-2">
            {selectedStrategies.map(strategyId => {
              const strategy = strategyConfigs[strategyId]
              const data = strategyData[strategyId]
              
              if (!strategy || !data || data.error) return null

              const recentSignals = data.signals?.slice(-10) || []
              const buyCount = recentSignals.filter(s => s.signal === 'BUY').length
              const sellCount = recentSignals.filter(s => s.signal === 'SELL').length
              const holdCount = recentSignals.filter(s => s.signal === 'HOLD').length

              return (
                <div key={strategyId} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-2 h-2 rounded-full" 
                      style={{ backgroundColor: strategy.color }}
                    ></div>
                    <span className="font-medium">{strategy.name}</span>
                  </div>
                  <div className="flex gap-3 text-muted-foreground">
                    <span className="text-green-600">B:{buyCount}</span>
                    <span className="text-red-600">S:{sellCount}</span>
                    <span className="text-gray-600">H:{holdCount}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Help Text */}
      {selectedStrategies.length === 0 && (
        <div className="text-center py-4">
          <div className="text-sm text-muted-foreground">
            Select strategies above to overlay signals on the chart
          </div>
        </div>
      )}

      {/* Clear All Button */}
      {selectedStrategies.length > 0 && (
        <div className="pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => selectedStrategies.forEach(id => onStrategyToggle(id, false))}
            className="w-full"
          >
            Clear All Strategies
          </Button>
        </div>
      )}
    </div>
  )
}

export default StrategySelector