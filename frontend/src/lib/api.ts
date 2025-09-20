import axios, { AxiosInstance, AxiosResponse } from 'axios'
import { 
  StockDataResponse, 
  StrategyResponse, 
  NewsResponse, 
  CompanyInfoResponse,
  EnhancedStockData
} from '../types'

const API_BASE_URL = 'http://localhost:8000'

const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
})

// Add request interceptor to include auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Add response interceptor to handle auth errors
api.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid, redirect to login
      localStorage.removeItem('token')
      window.location.reload()
    }
    return Promise.reject(error)
  }
)

interface MultiStrategyResults {
  [strategyType: string]: StrategyResponse | { error: string }
}

export const stockApi = {
  // Get OHLCV data for a ticker
  getStockData: async (ticker: string, period: string = '1y'): Promise<StockDataResponse> => {
    try {
      const response = await api.get(`/api/data/${ticker}?period=${period}`)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || error.message || 'Failed to fetch stock data')
    }
  },

  // Get strategy signals for a ticker
  getStrategySignals: async (strategyType: string, ticker: string): Promise<StrategyResponse> => {
    try {
      const response = await api.get(`/api/strategy/${strategyType}/${ticker}`)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || error.message || 'Failed to fetch strategy signals')
    }
  },

  // Get multiple strategy signals for a ticker
  getMultipleStrategySignals: async (strategyTypes: string[], ticker: string): Promise<MultiStrategyResults> => {
    const promises = strategyTypes.map(strategyType => 
      api.get(`/api/strategy/${strategyType}/${ticker}`)
    )
    const responses = await Promise.allSettled(promises)
    
    const results: MultiStrategyResults = {}
    responses.forEach((response, index) => {
      const strategyType = strategyTypes[index]
      if (response.status === 'fulfilled') {
        results[strategyType] = response.value.data
      } else {
        results[strategyType] = { 
          error: response.reason?.response?.data?.message || response.reason?.message || 'Failed to fetch strategy data'
        }
      }
    })
    
    return results
  },

  // Get company information
  getCompanyInfo: async (ticker: string): Promise<CompanyInfoResponse> => {
    try {
      const response = await api.get(`/api/company/${ticker}`)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || error.message || 'Failed to fetch company info')
    }
  },

  // Get comprehensive company details
  getCompanyDetails: async (ticker: string): Promise<CompanyInfoResponse> => {
    try {
      const response = await api.get(`/api/company/${ticker}/details`)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || error.message || 'Failed to fetch company details')
    }
  },

  // Get news for a ticker
  getNews: async (ticker: string, limit: number = 10): Promise<NewsResponse> => {
    try {
      const response = await api.get(`/api/news/${ticker}?limit=${limit}`)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || error.message || 'Failed to fetch news')
    }
  },

  // Get enhanced stock data with all information
  getEnhancedStockData: async (
    ticker: string, 
    period: string = '1y', 
    includeNews: boolean = true, 
    includeCompanyInfo: boolean = true
  ): Promise<EnhancedStockData> => {
    const promises: Promise<AxiosResponse>[] = [
      api.get(`/api/data/${ticker}?period=${period}`)
    ]
    
    if (includeNews) {
      promises.push(api.get(`/api/news/${ticker}?limit=10`))
    }
    
    if (includeCompanyInfo) {
      promises.push(api.get(`/api/company/${ticker}/details`))
    }
    
    const responses = await Promise.allSettled(promises)
    
    const result: EnhancedStockData = {
      ticker,
      data: [],
      strategies: {},
      news: [],
      companyInfo: {
        basicInfo: {
          name: '',
          sector: '',
          industry: '',
          marketCap: 0,
          employees: 0
        },
        financialRatios: {
          pe: 0,
          pb: 0,
          roe: 0,
          debt_to_equity: 0,
          current_ratio: 0
        },
        balanceSheet: [],
        incomeStatement: [],
        cashFlow: [],
        shareholding: []
      },
      lastUpdated: new Date().toISOString(),
      cacheExpiry: new Date(Date.now() + 3600000).toISOString() // 1 hour
    }
    
    // Stock data (always included)
    if (responses[0].status === 'fulfilled') {
      result.data = responses[0].value.data.data || []
    } else {
      console.error('Failed to fetch stock data:', responses[0].reason)
    }
    
    // News data (if requested)
    if (includeNews && responses[1]) {
      if (responses[1].status === 'fulfilled') {
        result.news = responses[1].value.data.articles || []
      } else {
        console.error('Failed to fetch news:', responses[1].reason)
      }
    }
    
    // Company info (if requested)
    if (includeCompanyInfo && responses[2]) {
      if (responses[2].status === 'fulfilled') {
        result.companyInfo = responses[2].value.data.data || result.companyInfo
      } else {
        console.error('Failed to fetch company info:', responses[2].reason)
      }
    }
    
    return result
  }
}

export default api