// Enhanced stock data hook with integrated caching
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { stockApi } from '../lib/api'
import { cacheManager } from '../lib/cache'
import { 
  EnhancedStockData, 
  StrategyResponse, 
  NewsResponse, 
  CompanyInfoResponse 
} from '../types'

interface UseEnhancedStockDataOptions {
  period?: string
  includeNews?: boolean
  includeCompanyInfo?: boolean
  staleTime?: number
  gcTime?: number
  refetchOnWindowFocus?: boolean
  enabled?: boolean
}

interface UseMultipleStrategiesOptions {
  staleTime?: number
  gcTime?: number
  enabled?: boolean
}

interface UseCompanyNewsOptions {
  limit?: number
  staleTime?: number
  gcTime?: number
  enabled?: boolean
}

interface UseCompanyDetailsOptions {
  staleTime?: number
  gcTime?: number
  enabled?: boolean
}

interface PrefetchStockDataOptions {
  period?: string
  includeNews?: boolean
  includeCompanyInfo?: boolean
}

// Custom hook for enhanced stock data with caching
export const useEnhancedStockData = (ticker: string, options: UseEnhancedStockDataOptions = {}) => {
  const {
    period = '1y',
    includeNews = true,
    includeCompanyInfo = true,
    staleTime = 5 * 60 * 1000, // 5 minutes
    gcTime = 60 * 60 * 1000, // 1 hour
    refetchOnWindowFocus = false,
    enabled = true
  } = options

  return useQuery<EnhancedStockData, Error>({
    queryKey: ['enhancedStockData', ticker, period, includeNews, includeCompanyInfo],
    queryFn: async (): Promise<EnhancedStockData> => {
      // Try to get from our custom cache first
      const cacheKey = `${ticker}_${period}_${includeNews}_${includeCompanyInfo}`
      const cachedData = await cacheManager.get('stockData', cacheKey)
      
      if (cachedData) {
        console.log(`Using cached data for ${ticker}`)
        return cachedData
      }

      // Fetch fresh data if not in cache
      console.log(`Fetching fresh data for ${ticker}`)
      const data = await stockApi.getEnhancedStockData(ticker, period, includeNews, includeCompanyInfo)
      
      // Store in our custom cache
      await cacheManager.set('stockData', cacheKey, data)
      
      return data
    },
    staleTime,
    gcTime,
    refetchOnWindowFocus,
    enabled: enabled && !!ticker
  })
}

// Hook for multiple strategy data
export const useMultipleStrategies = (
  ticker: string, 
  strategyIds: string[] = [], 
  options: UseMultipleStrategiesOptions = {}
) => {
  const {
    staleTime = 5 * 60 * 1000, // 5 minutes
    gcTime = 60 * 60 * 1000, // 1 hour
    enabled = true
  } = options

  return useQuery<Record<string, StrategyResponse | { error: string }>, Error>({
    queryKey: ['multipleStrategies', ticker, [...strategyIds].sort()],
    queryFn: async (): Promise<Record<string, StrategyResponse | { error: string }>> => {
      if (!strategyIds.length) return {}

      const results: Record<string, StrategyResponse | { error: string }> = {}
      
      // Try to get cached data for each strategy
      for (const strategyId of strategyIds) {
        const cacheKey = `${strategyId}_${ticker}`
        const cachedData = await cacheManager.get('strategies', cacheKey)
        
        if (cachedData) {
          results[strategyId] = cachedData
        }
      }

      // Find strategies that need fresh data
      const strategiesNeedingFetch = strategyIds.filter(id => !results[id])
      
      if (strategiesNeedingFetch.length > 0) {
        console.log(`Fetching fresh strategy data for ${ticker}:`, strategiesNeedingFetch)
        const freshData = await stockApi.getMultipleStrategySignals(strategiesNeedingFetch, ticker)
        
        // Store fresh data in cache and results
        for (const [strategyId, data] of Object.entries(freshData)) {
          if (!('error' in data)) {
            await cacheManager.set('strategies', `${strategyId}_${ticker}`, data)
            results[strategyId] = data
          } else {
            results[strategyId] = { error: data.error }
          }
        }
      }

      return results
    },
    staleTime,
    gcTime,
    enabled: enabled && !!ticker && strategyIds.length > 0
  })
}

// Hook for company news
export const useCompanyNews = (ticker: string, options: UseCompanyNewsOptions = {}) => {
  const {
    limit = 10,
    staleTime = 15 * 60 * 1000, // 15 minutes
    gcTime = 30 * 60 * 1000, // 30 minutes
    enabled = true
  } = options

  return useQuery<NewsResponse, Error>({
    queryKey: ['companyNews', ticker, limit],
    queryFn: async (): Promise<NewsResponse> => {
      // Try cache first
      const cacheKey = `${ticker}_${limit}`
      const cachedData = await cacheManager.get('news', cacheKey)
      
      if (cachedData) {
        console.log(`Using cached news for ${ticker}`)
        return cachedData
      }

      // Fetch fresh news
      console.log(`Fetching fresh news for ${ticker}`)
      const data = await stockApi.getNews(ticker, limit)
      
      // Cache the data
      await cacheManager.set('news', cacheKey, data)
      
      return data
    },
    staleTime,
    gcTime,
    enabled: enabled && !!ticker
  })
}

// Hook for detailed company information
export const useCompanyDetails = (ticker: string, options: UseCompanyDetailsOptions = {}) => {
  const {
    staleTime = 60 * 60 * 1000, // 1 hour
    gcTime = 24 * 60 * 60 * 1000, // 24 hours
    enabled = true
  } = options

  return useQuery<CompanyInfoResponse, Error>({
    queryKey: ['companyDetails', ticker],
    queryFn: async (): Promise<CompanyInfoResponse> => {
      // Try cache first
      const cachedData = await cacheManager.get('companyInfo', ticker)
      
      if (cachedData) {
        console.log(`Using cached company details for ${ticker}`)
        return cachedData
      }

      // Fetch fresh data
      console.log(`Fetching fresh company details for ${ticker}`)
      const data = await stockApi.getCompanyDetails(ticker)
      
      // Cache the data
      await cacheManager.set('companyInfo', ticker, data)
      
      return data
    },
    staleTime,
    gcTime,
    enabled: enabled && !!ticker
  })
}

// Hook for cache management
export const useCacheManager = () => {
  const queryClient = useQueryClient()

  const clearCache = async (): Promise<void> => {
    await cacheManager.clearAll()
    queryClient.clear()
  }

  const clearExpiredCache = async (): Promise<void> => {
    await cacheManager.clearExpired()
  }

  const getCacheStats = async () => {
    return await cacheManager.getStats()
  }

  const invalidateStockData = (ticker: string): void => {
    queryClient.invalidateQueries({ queryKey: ['enhancedStockData', ticker] })
    queryClient.invalidateQueries({ queryKey: ['multipleStrategies', ticker] })
    queryClient.invalidateQueries({ queryKey: ['companyNews', ticker] })
    queryClient.invalidateQueries({ queryKey: ['companyDetails', ticker] })
  }

  return {
    clearCache,
    clearExpiredCache,
    getCacheStats,
    invalidateStockData
  }
}

// Utility function to prefetch data
export const prefetchStockData = async (
  queryClient: any, 
  ticker: string, 
  options: PrefetchStockDataOptions = {}
): Promise<void> => {
  const { period = '1y', includeNews = true, includeCompanyInfo = true } = options

  await queryClient.prefetchQuery({
    queryKey: ['enhancedStockData', ticker, period, includeNews, includeCompanyInfo],
    queryFn: async (): Promise<EnhancedStockData> => {
      const cacheKey = `${ticker}_${period}_${includeNews}_${includeCompanyInfo}`
      const cachedData = await cacheManager.get('stockData', cacheKey)
      
      if (cachedData) {
        return cachedData
      }

      const data = await stockApi.getEnhancedStockData(ticker, period, includeNews, includeCompanyInfo)
      await cacheManager.set('stockData', cacheKey, data)
      
      return data
    },
    staleTime: 5 * 60 * 1000
  })
}