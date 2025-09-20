import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

// Data sampling utility for large datasets
export const sampleData = <T>(data: T[], maxPoints: number = 500): T[] => {
  if (data.length <= maxPoints) return data
  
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

// Debounce utility with proper typing
export const debounce = <T extends (...args: any[]) => any>(
  func: T, 
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout | null = null
  
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout)
    timeout = setTimeout(() => func(...args), wait)
  }
}

// Format number with proper locale support
export const formatNumber = (
  value: number, 
  options: Intl.NumberFormatOptions = {}
): string => {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
    ...options
  }).format(value)
}

// Format currency
export const formatCurrency = (
  value: number, 
  currency: string = 'USD'
): string => {
  return formatNumber(value, {
    style: 'currency',
    currency
  })
}

// Format percentage
export const formatPercentage = (
  value: number, 
  decimals: number = 2
): string => {
  return formatNumber(value, {
    style: 'percent',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })
}

// Format large numbers (K, M, B)
export const formatLargeNumber = (value: number): string => {
  const absValue = Math.abs(value)
  
  if (absValue >= 1e9) {
    return formatNumber(value / 1e9, { maximumFractionDigits: 1 }) + 'B'
  } else if (absValue >= 1e6) {
    return formatNumber(value / 1e6, { maximumFractionDigits: 1 }) + 'M'
  } else if (absValue >= 1e3) {
    return formatNumber(value / 1e3, { maximumFractionDigits: 1 }) + 'K'
  }
  
  return formatNumber(value)
}

// Date formatting utilities
export const formatDate = (
  date: string | Date, 
  options: Intl.DateTimeFormatOptions = {}
): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...options
  }).format(dateObj)
}

// Relative time formatting
export const formatRelativeTime = (date: string | Date): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - dateObj.getTime()) / 1000)
  
  if (diffInSeconds < 60) return 'just now'
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
  if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}d ago`
  
  return formatDate(dateObj)
}

// Color utilities for charts
export const getSignalColor = (signal: 'BUY' | 'SELL' | 'HOLD'): string => {
  switch (signal) {
    case 'BUY': return '#10b981' // green-500
    case 'SELL': return '#ef4444' // red-500
    case 'HOLD': return '#f59e0b' // amber-500
    default: return '#6b7280' // gray-500
  }
}

// Sentiment color mapping
export const getSentimentColor = (sentiment: 'positive' | 'negative' | 'neutral'): string => {
  switch (sentiment) {
    case 'positive': return '#10b981' // green-500
    case 'negative': return '#ef4444' // red-500
    case 'neutral': return '#6b7280' // gray-500
    default: return '#6b7280'
  }
}

// Risk level color mapping
export const getRiskColor = (riskLevel: 'Low' | 'Medium' | 'High'): string => {
  switch (riskLevel) {
    case 'Low': return '#10b981' // green-500
    case 'Medium': return '#f59e0b' // amber-500
    case 'High': return '#ef4444' // red-500
    default: return '#6b7280'
  }
}

// Validation utilities
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

export const isValidTicker = (ticker: string): boolean => {
  const tickerRegex = /^[A-Z]{1,5}$/
  return tickerRegex.test(ticker.toUpperCase())
}

// Array utilities
export const groupBy = <T, K extends keyof any>(
  array: T[], 
  key: (item: T) => K
): Record<K, T[]> => {
  return array.reduce((groups, item) => {
    const groupKey = key(item)
    if (!groups[groupKey]) {
      groups[groupKey] = []
    }
    groups[groupKey].push(item)
    return groups
  }, {} as Record<K, T[]>)
}

// Object utilities
export const omit = <T extends Record<string, any>, K extends keyof T>(
  obj: T, 
  keys: K[]
): Omit<T, K> => {
  const result = { ...obj }
  keys.forEach(key => delete result[key])
  return result
}

export const pick = <T extends Record<string, any>, K extends keyof T>(
  obj: T, 
  keys: K[]
): Pick<T, K> => {
  const result = {} as Pick<T, K>
  keys.forEach(key => {
    if (key in obj) {
      result[key] = obj[key]
    }
  })
  return result
}