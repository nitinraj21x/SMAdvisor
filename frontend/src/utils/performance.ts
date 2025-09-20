// Performance optimization utilities for MSAdvisor
import React from 'react'
import { OHLCVData } from '../types'

// Data sampling for large datasets
export const sampleData = <T>(data: T[], maxPoints: number = 500): T[] => {
  if (!data || data.length <= maxPoints) {
    return data
  }

  const step = Math.ceil(data.length / maxPoints)
  const sampled: T[] = []
  
  for (let i = 0; i < data.length; i += step) {
    sampled.push(data[i])
  }
  
  // Always include the last data point
  if (sampled[sampled.length - 1] !== data[data.length - 1]) {
    sampled.push(data[data.length - 1])
  }
  
  return sampled
}

// Debounce function for search and input handling
export const debounce = <T extends (...args: any[]) => any>(
  func: T, 
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout | undefined
  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

// Throttle function for scroll and resize events
export const throttle = <T extends (...args: any[]) => any>(
  func: T, 
  limit: number
): ((...args: Parameters<T>) => void) => {
  let inThrottle: boolean
  return function executedFunction(...args: Parameters<T>) {
    if (!inThrottle) {
      func(...args)
      inThrottle = true
      setTimeout(() => inThrottle = false, limit)
    }
  }
}

// Memoization utility for expensive calculations
export const memoize = <T extends (...args: any[]) => any>(
  fn: T, 
  getKey: (...args: Parameters<T>) => string = (...args) => JSON.stringify(args)
): T => {
  const cache = new Map<string, ReturnType<T>>()
  
  return ((...args: Parameters<T>): ReturnType<T> => {
    const key = getKey(...args)
    
    if (cache.has(key)) {
      return cache.get(key)!
    }
    
    const result = fn(...args)
    cache.set(key, result)
    
    // Limit cache size to prevent memory leaks
    if (cache.size > 100) {
      const firstKey = cache.keys().next().value
      cache.delete(firstKey)
    }
    
    return result
  }) as T
}

// Virtual scrolling utility for large lists
interface VirtualScrollingResult<T> {
  visibleItems: T[]
  offsetY: number
  totalHeight: number
  onScroll: (e: React.UIEvent<HTMLElement>) => void
}

export const useVirtualScrolling = <T>(
  items: T[], 
  containerHeight: number, 
  itemHeight: number
): VirtualScrollingResult<T> => {
  const [scrollTop, setScrollTop] = React.useState(0)
  
  const visibleCount = Math.ceil(containerHeight / itemHeight)
  const startIndex = Math.floor(scrollTop / itemHeight)
  const endIndex = Math.min(startIndex + visibleCount + 1, items.length)
  
  const visibleItems = items.slice(startIndex, endIndex)
  const offsetY = startIndex * itemHeight
  
  return {
    visibleItems,
    offsetY,
    totalHeight: items.length * itemHeight,
    onScroll: (e: React.UIEvent<HTMLElement>) => setScrollTop(e.currentTarget.scrollTop)
  }
}

// Performance monitoring utilities
export const performanceMonitor = {
  // Measure component render time
  measureRender: <T>(componentName: string, renderFn: () => T): T => {
    const start = performance.now()
    const result = renderFn()
    const end = performance.now()
    
    if (end - start > 16) { // More than one frame (16ms)
      console.warn(`Slow render detected in ${componentName}: ${(end - start).toFixed(2)}ms`)
    }
    
    return result
  },

  // Measure API call performance
  measureApiCall: async <T>(apiName: string, apiCall: () => Promise<T>): Promise<T> => {
    const start = performance.now()
    try {
      const result = await apiCall()
      const end = performance.now()
      
      console.log(`API call ${apiName} completed in ${(end - start).toFixed(2)}ms`)
      return result
    } catch (error) {
      const end = performance.now()
      console.error(`API call ${apiName} failed after ${(end - start).toFixed(2)}ms:`, error)
      throw error
    }
  },

  // Memory usage monitoring
  logMemoryUsage: (context: string = ''): void => {
    if ('memory' in performance) {
      const memory = (performance as any).memory
      const { usedJSHeapSize, totalJSHeapSize, jsHeapSizeLimit } = memory
      const contextStr = context || ''
      console.log(`Memory usage ${contextStr}:`, {
        used: `${(usedJSHeapSize / 1024 / 1024).toFixed(2)} MB`,
        total: `${(totalJSHeapSize / 1024 / 1024).toFixed(2)} MB`,
        limit: `${(jsHeapSizeLimit / 1024 / 1024).toFixed(2)} MB`
      })
    }
  }
}

// React performance hooks
export const usePerformanceOptimization = () => {
  const [renderCount, setRenderCount] = React.useState(0)
  
  React.useEffect(() => {
    setRenderCount(prev => prev + 1)
  })
  
  const logRenderCount = React.useCallback((componentName: string) => {
    if (renderCount > 10) {
      console.warn(`Component ${componentName} has rendered ${renderCount} times`)
    }
  }, [renderCount])
  
  return { renderCount, logRenderCount }
}

// Intersection Observer hook for lazy loading
interface IntersectionObserverResult {
  elementRef: React.RefObject<HTMLElement>
  isIntersecting: boolean
  entry: IntersectionObserverEntry | null
}

export const useIntersectionObserver = (
  options: IntersectionObserverInit = {}
): IntersectionObserverResult => {
  const [isIntersecting, setIsIntersecting] = React.useState(false)
  const [entry, setEntry] = React.useState<IntersectionObserverEntry | null>(null)
  const elementRef = React.useRef<HTMLElement>(null)
  
  React.useEffect(() => {
    const element = elementRef.current
    if (!element) return
    
    const observer = new IntersectionObserver(([entry]) => {
      setIsIntersecting(entry.isIntersecting)
      setEntry(entry)
    }, options)
    
    observer.observe(element)
    
    return () => observer.disconnect()
  }, [options])
  
  return { elementRef, isIntersecting, entry }
}

// Bundle size optimization utilities
export const lazyImport = <T extends React.ComponentType<any>>(
  importFn: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> => {
  return React.lazy(() => 
    importFn().catch(error => {
      console.error('Lazy import failed:', error)
      // Return a fallback component
      return { 
        default: (() => React.createElement('div', null, 'Failed to load component')) as unknown as T
      }
    })
  )
}

// Chart data optimization
interface ChartOptimizationOptions {
  maxPoints?: number
  preserveExtremes?: boolean
  smoothing?: boolean
}

export const optimizeChartData = (
  data: OHLCVData[], 
  options: ChartOptimizationOptions = {}
): OHLCVData[] => {
  const {
    maxPoints = 500,
    preserveExtremes = true,
    smoothing = false
  } = options
  
  if (!data || data.length <= maxPoints) {
    return data
  }
  
  let optimized = sampleData(data, maxPoints)
  
  // Preserve extreme values (highs and lows)
  if (preserveExtremes) {
    const sortedByHigh = [...data].sort((a, b) => b.high - a.high)
    const sortedByLow = [...data].sort((a, b) => a.low - b.low)
    
    // Add top 5 highs and lows if not already included
    const extremes = [
      ...sortedByHigh.slice(0, 5),
      ...sortedByLow.slice(0, 5)
    ]
    
    extremes.forEach(extreme => {
      if (!optimized.find(item => item.date === extreme.date)) {
        optimized.push(extreme)
      }
    })
    
    // Re-sort by date
    optimized.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  }
  
  // Apply smoothing if requested
  if (smoothing) {
    optimized = applyMovingAverage(optimized, 3)
  }
  
  return optimized
}

// Simple moving average for smoothing
const applyMovingAverage = (data: OHLCVData[], window: number): OHLCVData[] => {
  return data.map((item, index) => {
    if (index < window - 1) return item
    
    const slice = data.slice(index - window + 1, index + 1)
    const avgClose = slice.reduce((sum, d) => sum + d.close, 0) / window
    
    return {
      ...item,
      close: avgClose
    }
  })
}

// Request animation frame utilities
export const useAnimationFrame = (callback: (deltaTime: number) => void): void => {
  const requestRef = React.useRef<number>()
  const previousTimeRef = React.useRef<number>()
  
  const animate = React.useCallback((time: number) => {
    if (previousTimeRef.current !== undefined) {
      const deltaTime = time - previousTimeRef.current
      callback(deltaTime)
    }
    previousTimeRef.current = time
    requestRef.current = requestAnimationFrame(animate)
  }, [callback])
  
  React.useEffect(() => {
    requestRef.current = requestAnimationFrame(animate)
    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current)
      }
    }
  }, [animate])
}

export default {
  sampleData,
  debounce,
  throttle,
  memoize,
  performanceMonitor,
  optimizeChartData,
  lazyImport
}