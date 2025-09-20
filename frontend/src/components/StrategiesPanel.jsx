import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { stockApi } from '../lib/api'
import { TrendingUp, TrendingDown, Minus, Info, Target, BarChart3, Activity, Zap, DollarSign, TrendingUp as Growth } from 'lucide-react'

const strategies = [
  {
    id: 'swing_trading',
    name: 'Swing Trading',
    description: 'Medium-term trades (days–weeks), blending momentum + reversal.',
    formula: 'Buy: RSI < 30 and MACD bullish crossover. Sell: RSI > 70 or MACD bearish crossover.',
    tooltip: 'Captures price swings over several days to weeks. Uses RSI to identify oversold/overbought conditions and MACD for momentum confirmation.',
    icon: Activity,
    active: true,
    riskLevel: 'Medium',
    timeframe: '3-15 days'
  },
  {
    id: 'trend_following',
    name: 'Trend Following',
    description: 'Capture long-lasting trends using moving averages.',
    formula: 'Buy: 20-day EMA > 50-day EMA. Sell: 20-day EMA < 50-day EMA.',
    tooltip: 'Follows the market trend using exponential moving averages. Best for trending markets with clear direction.',
    icon: TrendingUp,
    active: true,
    riskLevel: 'Low',
    timeframe: '2-8 weeks'
  },
  {
    id: 'mean_reversion',
    name: 'Mean Reversion',
    description: 'Price reverts back to average after extreme deviations.',
    formula: 'Buy: Price < Lower Bollinger Band (20, 2σ). Sell: Price > Upper Bollinger Band (20, 2σ).',
    tooltip: 'Assumes prices will return to their average after extreme moves. Uses Bollinger Bands to identify overbought/oversold conditions.',
    icon: Target,
    active: true,
    riskLevel: 'Medium',
    timeframe: '1-5 days'
  },
  {
    id: 'breakouts',
    name: 'Breakouts',
    description: 'Trade strong upward/downward moves after consolidation.',
    formula: 'Buy: Price closes above 20-day high. Sell: Price falls below 20-day low.',
    tooltip: 'Identifies when price breaks out of consolidation patterns. Captures momentum from significant price movements.',
    icon: Zap,
    active: false,
    riskLevel: 'High',
    timeframe: '1-3 days'
  },
  {
    id: 'pairs_trading',
    name: 'Pairs Trading',
    description: 'Exploit temporary divergence between correlated assets.',
    formula: 'Compute spread = StockA – β×StockB. If spread > +2σ → Short A, Long B.',
    tooltip: 'Statistical arbitrage strategy that trades the relative performance of two correlated stocks.',
    icon: BarChart3,
    active: false,
    riskLevel: 'Medium',
    timeframe: '1-4 weeks'
  },
  {
    id: 'value_investing',
    name: 'Value Investing',
    description: 'Buy undervalued companies based on fundamentals.',
    formula: 'Select stocks where P/E < sector average AND P/B < 1.5.',
    tooltip: 'Long-term strategy focusing on undervalued companies with strong fundamentals. Requires patience and fundamental analysis.',
    icon: DollarSign,
    active: false,
    riskLevel: 'Low',
    timeframe: '6-24 months'
  },
  {
    id: 'growth_investing',
    name: 'Growth Investing',
    description: 'Buy companies with strong revenue & EPS growth.',
    formula: 'Select stocks where Revenue Growth YoY > 15% AND EPS Growth YoY > 10%.',
    tooltip: 'Focuses on companies with above-average growth rates. Suitable for investors seeking capital appreciation.',
    icon: Growth,
    active: false,
    riskLevel: 'Medium',
    timeframe: '3-12 months'
  }
]

function StrategyTooltip({ strategy, children }) {
  const [showTooltip, setShowTooltip] = useState(false)

  return (
    <div className="relative">
      <div
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        {children}
      </div>
      
      {showTooltip && (
        <div className="absolute left-full ml-2 top-0 z-50 w-80 p-4 bg-popover border border-border rounded-lg shadow-lg">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <strategy.icon className="h-5 w-5 text-primary" />
              <h4 className="font-semibold">{strategy.name}</h4>
            </div>
            
            <p className="text-sm text-muted-foreground">{strategy.tooltip}</p>
            
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="font-medium">Risk Level:</span>
                <span className={`ml-1 px-2 py-1 rounded ${
                  strategy.riskLevel === 'Low' ? 'bg-green-100 text-green-700' :
                  strategy.riskLevel === 'Medium' ? 'bg-yellow-100 text-yellow-700' :
                  'bg-red-100 text-red-700'
                }`}>
                  {strategy.riskLevel}
                </span>
              </div>
              <div>
                <span className="font-medium">Timeframe:</span>
                <span className="ml-1">{strategy.timeframe}</span>
              </div>
            </div>
            
            <div className="pt-2 border-t">
              <div className="text-xs font-medium mb-1">Formula:</div>
              <div className="text-xs text-muted-foreground bg-muted p-2 rounded">
                {strategy.formula}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function StrategiesPanel({ selectedCompany, selectedStrategy, onStrategySelect }) {
  const [hoveredStrategy, setHoveredStrategy] = useState(null)

  // Get strategy data for selected company and strategy
  const { data: strategyData, isLoading } = useQuery({
    queryKey: ['strategy', selectedStrategy, selectedCompany?.ticker],
    queryFn: () => stockApi.getStrategySignals(selectedStrategy, selectedCompany.ticker),
    enabled: !!selectedStrategy && !!selectedCompany
  })

  const getSignalIcon = (signal) => {
    switch (signal) {
      case 'BUY':
        return <TrendingUp className="h-4 w-4 text-green-600" />
      case 'SELL':
        return <TrendingDown className="h-4 w-4 text-red-600" />
      default:
        return <Minus className="h-4 w-4 text-gray-600" />
    }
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

  return (
    <div className="h-full flex flex-col">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Target className="h-5 w-5" />
          Trading Strategies
        </CardTitle>
        {selectedCompany && (
          <p className="text-sm text-muted-foreground">
            Analysis for {selectedCompany.ticker}
          </p>
        )}
      </CardHeader>
      
      <CardContent className="flex-1 overflow-hidden flex flex-col">
        {/* Active Strategies */}
        <div className="mb-6">
          <h3 className="text-sm font-medium text-muted-foreground mb-3">Active Strategies</h3>
          <div className="space-y-2">
            {strategies.filter(s => s.active).map((strategy) => (
              <StrategyTooltip key={strategy.id} strategy={strategy}>
                <Button
                  variant={selectedStrategy === strategy.id ? "default" : "ghost"}
                  className={`w-full justify-start text-left h-auto p-3 relative ${
                    !selectedCompany ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                  onClick={() => selectedCompany && onStrategySelect(strategy.id)}
                  disabled={!selectedCompany}
                  onMouseEnter={() => setHoveredStrategy(strategy.id)}
                  onMouseLeave={() => setHoveredStrategy(null)}
                >
                  <div className="flex items-start gap-3 w-full">
                    <strategy.icon className="h-5 w-5 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium flex items-center gap-2">
                        {strategy.name}
                        <Info className="h-3 w-3 text-muted-foreground" />
                      </div>
                      {selectedStrategy === strategy.id && selectedCompany && (
                        <div className="mt-2">
                          {isLoading ? (
                            <div className="text-xs text-muted-foreground">Analyzing...</div>
                          ) : strategyData ? (
                            <div className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-xs font-medium ${getSignalColor(strategyData.current_signal)}`}>
                              {getSignalIcon(strategyData.current_signal)}
                              {strategyData.current_signal}
                            </div>
                          ) : (
                            <div className="text-xs text-red-600">Error loading data</div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </Button>
              </StrategyTooltip>
            ))}
          </div>
        </div>

        {/* Strategy Details */}
        {selectedStrategy && selectedCompany && strategyData && (
          <div className="mb-4">
            <h3 className="text-sm font-medium text-muted-foreground mb-3">Strategy Details</h3>
            <div className="space-y-3 p-3 bg-muted/50 rounded-lg">
              <div>
                <h4 className="text-sm font-medium mb-1">Description</h4>
                <p className="text-xs text-muted-foreground">{strategyData.description}</p>
              </div>
              <div>
                <h4 className="text-sm font-medium mb-1">Formula</h4>
                <p className="text-xs text-muted-foreground bg-background p-2 rounded">
                  {strategyData.formula}
                </p>
              </div>
              <div>
                <h4 className="text-sm font-medium mb-2">Recent Signals</h4>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {strategyData.signals.slice(-5).reverse().map((signal, index) => (
                    <div key={index} className="flex items-center justify-between p-1.5 bg-background rounded text-xs">
                      <div className="flex items-center gap-1.5">
                        {getSignalIcon(signal.signal)}
                        <span className="font-medium">{signal.signal}</span>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">${signal.price.toFixed(2)}</div>
                        <div className="text-muted-foreground">{new Date(signal.date).toLocaleDateString()}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Coming Soon Strategies */}
        <div className="flex-1">
          <h3 className="text-sm font-medium text-muted-foreground mb-3">Coming Soon</h3>
          <div className="space-y-2">
            {strategies.filter(s => !s.active).map((strategy) => (
              <StrategyTooltip key={strategy.id} strategy={strategy}>
                <div className="w-full p-3 rounded border border-dashed border-muted-foreground/30 opacity-60">
                  <div className="flex items-start gap-3">
                    <strategy.icon className="h-5 w-5 mt-0.5 flex-shrink-0 text-muted-foreground" />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-muted-foreground flex items-center gap-2">
                        {strategy.name}
                        <Info className="h-3 w-3" />
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {strategy.timeframe} • {strategy.riskLevel} Risk
                      </div>
                    </div>
                  </div>
                </div>
              </StrategyTooltip>
            ))}
          </div>
        </div>

        {/* Help Text */}
        {!selectedCompany && (
          <div className="mt-4 p-3 bg-muted/50 rounded-lg text-center">
            <Info className="h-5 w-5 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">
              Select a company from the market explorer to analyze strategies
            </p>
          </div>
        )}
      </CardContent>
    </div>
  )
}

export default StrategiesPanel