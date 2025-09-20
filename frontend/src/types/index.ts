// Enhanced data models and TypeScript interfaces for MSAdvisor

// Basic stock data structures
export interface OHLCVData {
  date: string
  open: number
  high: number
  low: number
  close: number
  volume: number
}

// Strategy and signal related interfaces
export interface StrategySignal {
  date: string
  signal: 'BUY' | 'SELL' | 'HOLD'
  price: number
  confidence: number
  indicator_values: Record<string, number>
}

export interface Strategy {
  id: string
  name: string
  description: string
  formula: string
  tooltip: string
  color: string
  active: boolean
  riskLevel: 'Low' | 'Medium' | 'High'
  timeframe: string
}

// News related interfaces
export interface NewsArticle {
  title: string
  summary: string
  publishedAt: string
  source: string
  url: string
  thumbnail?: string
  sentiment?: 'positive' | 'negative' | 'neutral'
}

// Company information interfaces
export interface CompanyBasicInfo {
  name: string
  sector: string
  industry: string
  marketCap: number
  employees: number
  website?: string
  description?: string
}

export interface FinancialRatios {
  pe: number
  pb: number
  roe: number
  debt_to_equity: number
  current_ratio: number
  quick_ratio?: number
  gross_margin?: number
  operating_margin?: number
  net_margin?: number
}

export interface BalanceSheetData {
  period: string
  totalAssets: number
  totalLiabilities: number
  totalEquity: number
  cash: number
  debt: number
  workingCapital: number
}

export interface IncomeStatementData {
  period: string
  revenue: number
  grossProfit: number
  operatingIncome: number
  netIncome: number
  eps: number
  ebitda: number
}

export interface CashFlowData {
  period: string
  operatingCashFlow: number
  investingCashFlow: number
  financingCashFlow: number
  freeCashFlow: number
  capex: number
}

export interface ShareholdingData {
  category: string
  holder: string
  percent: number
  percentage: number
  shares?: number
}

export interface CompanyData {
  basicInfo: CompanyBasicInfo
  financialRatios: FinancialRatios
  balanceSheet: BalanceSheetData[]
  incomeStatement: IncomeStatementData[]
  cashFlow: CashFlowData[]
  shareholding: ShareholdingData[]
}

// Enhanced stock data model
export interface EnhancedStockData {
  ticker: string
  data: OHLCVData[]
  strategies: {
    [strategyId: string]: StrategySignal[]
  }
  news: NewsArticle[]
  companyInfo: CompanyData
  lastUpdated: string
  cacheExpiry: string
}

// Cache management interfaces
export interface CacheEntry {
  key: string
  data: any
  timestamp: number
  expiry: number
  version: string
}

export interface CacheConfig {
  stockData: { ttl: number }
  news: { ttl: number }
  companyInfo: { ttl: number }
  strategies: { ttl: number }
}

// Component prop interfaces
export interface Company {
  ticker: string
  name: string
  sector: string
}

export interface FullscreenChartProps {
  isOpen: boolean
  onClose: () => void
  stockData: OHLCVData[]
  selectedCompany: Company
  availableStrategies: Strategy[]
  onStrategyToggle: (strategyId: string, enabled: boolean) => void
  selectedStrategies: string[]
}

export interface NewsSectionProps {
  ticker: string
  maxArticles?: number
  refreshInterval?: number
  onArticleClick?: (article: NewsArticle) => void
}

export interface CompanyDetailsModalProps {
  isOpen: boolean
  onClose: () => void
  ticker: string
  companyData?: CompanyData
}

export interface StrategySelectorProps {
  availableStrategies: Strategy[]
  selectedStrategies: string[]
  onStrategyToggle: (strategyId: string, enabled: boolean) => void
  loadingStrategies: string[]
  ticker: string
}

// API response interfaces
export interface StockDataResponse {
  ticker: string
  data: OHLCVData[]
  period: string
  lastUpdated: string
}

export interface StrategyResponse {
  strategy: string
  ticker: string
  signals: StrategySignal[]
  current_signal: 'BUY' | 'SELL' | 'HOLD'
  description: string
  formula: string
  performance?: {
    total_signals: number
    buy_signals: number
    sell_signals: number
    hold_signals: number
  }
}

export interface NewsResponse {
  ticker: string
  articles: NewsArticle[]
  lastUpdated: string
  totalArticles: number
}

export interface CompanyInfoResponse {
  ticker: string
  data: CompanyData
  lastUpdated: string
}

// Error handling interfaces
export interface ApiError {
  message: string
  code: string
  details?: any
  timestamp: string
}

export interface ErrorBoundaryState {
  hasError: boolean
  error?: Error
  errorInfo?: any
}

// Loading state interfaces
export interface LoadingState {
  isLoading: boolean
  error?: string | null
  data?: any
}

export interface MultiLoadingState {
  [key: string]: LoadingState
}