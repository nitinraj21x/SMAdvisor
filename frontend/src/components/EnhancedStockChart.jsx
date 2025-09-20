import React from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Area, ComposedChart } from 'recharts'
import { Maximize2, X } from 'lucide-react'
import { Button } from './ui/button'

function EnhancedStockChart({ 
  data, 
  signals = [], 
  strategyType, 
  title, 
  isLoading,
  isFullscreen = false,
  selectedStrategies = [],
  strategyData = {},
  onFullscreenToggle
}) {
  // Combine stock data with signals (enhanced for multiple strategies)
  const chartData = data.map(item => {
    let enhancedItem = { ...item }
    
    // Handle single strategy mode (backward compatibility)
    if (signals.length > 0) {
      const signal = signals.find(s => s.date === item.date)
      enhancedItem.signal = signal?.signal || null
      enhancedItem.signalPrice = signal?.price || null
      enhancedItem.indicatorValues = signal?.indicator_values || {}
    }
    
    // Handle multiple strategies in fullscreen mode
    if (isFullscreen && selectedStrategies.length > 0) {
      selectedStrategies.forEach(strategyId => {
        const strategy = strategyData[strategyId]
        if (strategy && strategy.signals) {
          const signal = strategy.signals.find(s => s.date === item.date)
          if (signal) {
            enhancedItem[`${strategyId}_signal`] = signal.signal
            enhancedItem[`${strategyId}_price`] = signal.price
            enhancedItem[`${strategyId}_indicators`] = signal.indicator_values
          }
        }
      })
    }
    
    return enhancedItem
  })

  // Strategy-specific colors and configurations
  const strategyConfig = {
    swing_trading: {
      color: '#8b5cf6', // Purple
      name: 'Swing Trading',
      showIndicators: true
    },
    trend_following: {
      color: '#06b6d4', // Cyan
      name: 'Trend Following',
      showIndicators: true
    },
    mean_reversion: {
      color: '#f59e0b', // Amber
      name: 'Mean Reversion',
      showIndicators: true
    },
    breakouts: {
      color: '#ef4444', // Red
      name: 'Breakouts',
      showIndicators: true
    },
    pairs_trading: {
      color: '#10b981', // Green
      name: 'Pairs Trading',
      showIndicators: true
    },
    value_investing: {
      color: '#6366f1', // Indigo
      name: 'Value Investing',
      showIndicators: true
    },
    growth_investing: {
      color: '#f59e0b', // Orange
      name: 'Growth Investing',
      showIndicators: true
    }
  }

  const config = strategyConfig[strategyType] || { color: '#6b7280', name: 'Strategy', showIndicators: false }

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="bg-white p-4 border rounded-lg shadow-lg min-w-[200px] max-w-[400px]">
          <p className="font-medium mb-2">{label}</p>
          <div className="space-y-1">
            <p className="text-blue-600">
              <span className="font-medium">Close:</span> ${data.close.toFixed(2)}
            </p>
            <p className="text-gray-600">
              <span className="font-medium">Volume:</span> {data.volume.toLocaleString()}
            </p>
            <p className="text-gray-600">
              <span className="font-medium">Range:</span> ${data.low.toFixed(2)} - ${data.high.toFixed(2)}
            </p>
            
            {/* Single strategy signal (backward compatibility) */}
            {data.signal && (
              <div className="pt-2 border-t">
                <p className={`font-medium ${
                  data.signal === 'BUY' ? 'text-green-600' : 
                  data.signal === 'SELL' ? 'text-red-600' : 'text-gray-600'
                }`}>
                  {config.name} Signal: {data.signal}
                </p>
                
                {/* Show indicator values */}
                {Object.entries(data.indicatorValues || {}).map(([key, value]) => (
                  <p key={key} className="text-xs text-gray-500">
                    {key}: {typeof value === 'number' ? value.toFixed(4) : value}
                  </p>
                ))}
              </div>
            )}
            
            {/* Multiple strategy signals (fullscreen mode) */}
            {isFullscreen && selectedStrategies.length > 0 && (
              <div className="pt-2 border-t">
                <p className="font-medium text-sm mb-2">Strategy Signals:</p>
                {selectedStrategies.map(strategyId => {
                  const signal = data[`${strategyId}_signal`]
                  const strategyConfig = strategyConfig[strategyId]
                  
                  if (signal) {
                    return (
                      <div key={strategyId} className="mb-2">
                        <p className={`text-sm font-medium ${
                          signal === 'BUY' ? 'text-green-600' : 
                          signal === 'SELL' ? 'text-red-600' : 'text-gray-600'
                        }`}>
                          {strategyConfig?.name || strategyId}: {signal}
                        </p>
                        
                        {/* Show strategy-specific indicators */}
                        {data[`${strategyId}_indicators`] && Object.entries(data[`${strategyId}_indicators`]).map(([key, value]) => (
                          <p key={`${strategyId}_${key}`} className="text-xs text-gray-500 ml-2">
                            {key}: {typeof value === 'number' ? value.toFixed(4) : value}
                          </p>
                        ))}
                      </div>
                    )
                  }
                  return null
                })}
              </div>
            )}
          </div>
        </div>
      )
    }
    return null
  }

  const CustomDot = (props) => {
    const { cx, cy, payload } = props
    const signalColors = {
      'BUY': '#16a34a',
      'SELL': '#dc2626',
      'HOLD': '#6b7280'
    }
    
    // Handle single strategy signals (backward compatibility)
    if (payload.signal) {
      const color = signalColors[payload.signal] || '#6b7280'
      
      return (
        <g>
          <circle 
            cx={cx} 
            cy={cy} 
            r={6} 
            fill="none" 
            stroke={color} 
            strokeWidth={2}
            opacity={0.6}
          />
          <circle 
            cx={cx} 
            cy={cy} 
            r={4} 
            fill={color} 
            stroke="white" 
            strokeWidth={2}
          />
          <text
            x={cx}
            y={cy - 12}
            textAnchor="middle"
            fontSize="10"
            fill={color}
            fontWeight="bold"
          >
            {payload.signal}
          </text>
        </g>
      )
    }
    
    // Handle multiple strategy signals (fullscreen mode)
    if (isFullscreen && selectedStrategies.length > 0) {
      const signals = selectedStrategies
        .map(strategyId => ({
          strategyId,
          signal: payload[`${strategyId}_signal`],
          color: strategyConfig[strategyId]?.color || '#6b7280'
        }))
        .filter(s => s.signal)
      
      if (signals.length > 0) {
        return (
          <g>
            {signals.map((s, index) => {
              const offset = (index - (signals.length - 1) / 2) * 8
              const color = signalColors[s.signal] || '#6b7280'
              
              return (
                <g key={s.strategyId}>
                  <circle 
                    cx={cx + offset} 
                    cy={cy} 
                    r={4} 
                    fill={color} 
                    stroke="white" 
                    strokeWidth={1}
                    opacity={0.8}
                  />
                  <text
                    x={cx + offset}
                    y={cy - 8}
                    textAnchor="middle"
                    fontSize="8"
                    fill={color}
                    fontWeight="bold"
                  >
                    {s.signal.charAt(0)}
                  </text>
                </g>
              )
            })}
          </g>
        )
      }
    }
    
    return null
  }

  // Calculate price range for better visualization
  const prices = data.map(d => d.close)
  const minPrice = Math.min(...prices)
  const maxPrice = Math.max(...prices)
  const priceRange = maxPrice - minPrice
  const yAxisMin = minPrice - (priceRange * 0.1)
  const yAxisMax = maxPrice + (priceRange * 0.1)

  return (
    <div className="w-full h-full flex flex-col overflow-hidden">
      <div className="flex items-center justify-between mb-2 flex-shrink-0">
        <h3 className="text-lg font-medium">{title}</h3>
        <div className="flex items-center gap-2">
          {/* Strategy indicators */}
          {isFullscreen && selectedStrategies.length > 0 ? (
            <div className="flex items-center gap-2">
              {selectedStrategies.map(strategyId => {
                const strategyConf = strategyConfig[strategyId]
                return (
                  <div key={strategyId} className="flex items-center gap-1">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: strategyConf?.color || '#6b7280' }}
                    ></div>
                    <span className="text-xs text-muted-foreground">{strategyConf?.name || strategyId}</span>
                  </div>
                )
              })}
            </div>
          ) : strategyType && (
            <div className="flex items-center gap-2">
              <div 
                className="w-3 h-3 rounded-full" 
                style={{ backgroundColor: config.color }}
              ></div>
              <span className="text-sm text-muted-foreground">{config.name}</span>
            </div>
          )}
          
          {/* Loading indicator */}
          {isLoading && (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
          )}
          
          {/* Fullscreen toggle button (only show in normal mode) */}
          {!isFullscreen && onFullscreenToggle && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onFullscreenToggle}
              className="h-8 w-8 p-0"
              aria-label="Open fullscreen"
            >
              <Maximize2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
      
      <div className="flex-1 min-h-0 max-h-full overflow-hidden">
        <ResponsiveContainer width="100%" height={300}>
        <ComposedChart 
          data={chartData} 
          margin={{ 
            top: 10, 
            right: isFullscreen ? 50 : 30, 
            left: isFullscreen ? 50 : 20, 
            bottom: 10
          }}
        >
          <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
          <XAxis 
            dataKey="date" 
            tick={{ fontSize: isFullscreen ? 14 : 12 }}
            tickFormatter={(value) => {
              const date = new Date(value)
              return isFullscreen 
                ? date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })
                : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
            }}
            interval="preserveStartEnd"
          />
          <YAxis 
            domain={[yAxisMin, yAxisMax]}
            tick={{ fontSize: isFullscreen ? 14 : 12 }}
            tickFormatter={(value) => `$${value.toFixed(0)}`}
          />
          <Tooltip content={<CustomTooltip />} />
          
          {/* Price area chart for better visualization */}
          <Area
            type="monotone"
            dataKey="close"
            stroke={strategyType ? config.color : "#2563eb"}
            fill={strategyType ? config.color : "#2563eb"}
            fillOpacity={isFullscreen ? 0.05 : 0.1}
            strokeWidth={isFullscreen ? 3 : 2}
          />
          
          {/* Main price line */}
          <Line 
            type="monotone" 
            dataKey="close" 
            stroke={strategyType ? config.color : "#2563eb"}
            strokeWidth={isFullscreen ? 4 : 3}
            dot={<CustomDot />}
            activeDot={{ r: isFullscreen ? 8 : 6, stroke: strategyType ? config.color : "#2563eb", strokeWidth: 2 }}
          />
          
          {/* High/Low range indicators */}
          <Line 
            type="monotone" 
            dataKey="high" 
            stroke="#10b981" 
            strokeWidth={isFullscreen ? 2 : 1}
            strokeDasharray="2 2"
            dot={false}
            opacity={0.5}
          />
          <Line 
            type="monotone" 
            dataKey="low" 
            stroke="#ef4444" 
            strokeWidth={isFullscreen ? 2 : 1}
            strokeDasharray="2 2"
            dot={false}
            opacity={0.5}
          />
        </ComposedChart>
        </ResponsiveContainer>
      </div>
      
      {/* Enhanced Legend */}
      <div className="flex items-center justify-center gap-4 mt-2 text-xs flex-shrink-0">
        <div className="flex items-center gap-1">
          <div className={`w-3 h-3 rounded`} style={{ backgroundColor: strategyType ? config.color : "#2563eb" }}></div>
          <span>Price</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 bg-green-600 rounded-full"></div>
          <span>Buy Signal</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 bg-red-600 rounded-full"></div>
          <span>Sell Signal</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 bg-gray-600 rounded-full"></div>
          <span>Hold Signal</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-1 bg-green-500 opacity-50"></div>
          <span>Daily High</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-1 bg-red-500 opacity-50"></div>
          <span>Daily Low</span>
        </div>
      </div>
      
      {/* Strategy Performance Summary */}
      {signals.length > 0 && (
        <div className="mt-2 p-2 bg-muted/50 rounded-lg flex-shrink-0">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Strategy Performance (Last 30 days)</span>
            <div className="flex gap-4">
              {(() => {
                const recentSignals = signals.slice(-30)
                const buyCount = recentSignals.filter(s => s.signal === 'BUY').length
                const sellCount = recentSignals.filter(s => s.signal === 'SELL').length
                const holdCount = recentSignals.filter(s => s.signal === 'HOLD').length
                
                return (
                  <>
                    <span className="text-green-600">Buy: {buyCount}</span>
                    <span className="text-red-600">Sell: {sellCount}</span>
                    <span className="text-gray-600">Hold: {holdCount}</span>
                  </>
                )
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default EnhancedStockChart