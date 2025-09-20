import React, { useState } from 'react'
import { ExternalLink, Clock, TrendingUp, TrendingDown, Minus, RefreshCw } from 'lucide-react'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { useCompanyNews } from '../hooks/useEnhancedStockData'

// News article skeleton component for loading state
function NewsArticleSkeleton() {
  return (
    <div className="border border-border rounded-lg p-4 animate-pulse">
      <div className="flex gap-3">
        <div className="w-16 h-16 bg-muted rounded-lg flex-shrink-0"></div>
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-muted rounded w-3/4"></div>
          <div className="h-3 bg-muted rounded w-full"></div>
          <div className="h-3 bg-muted rounded w-2/3"></div>
          <div className="flex items-center gap-2 mt-2">
            <div className="h-3 bg-muted rounded w-20"></div>
            <div className="h-3 bg-muted rounded w-16"></div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Individual news article component
function NewsArticle({ article, onArticleClick }) {
  const handleClick = () => {
    if (onArticleClick) {
      onArticleClick(article)
    } else {
      // Default behavior: open in new tab
      window.open(article.url, '_blank', 'noopener,noreferrer')
    }
  }

  const getSentimentIcon = (sentiment) => {
    switch (sentiment) {
      case 'positive':
        return <TrendingUp className="h-3 w-3 text-green-600" />
      case 'negative':
        return <TrendingDown className="h-3 w-3 text-red-600" />
      default:
        return <Minus className="h-3 w-3 text-gray-600" />
    }
  }

  const getSentimentColor = (sentiment) => {
    switch (sentiment) {
      case 'positive':
        return 'text-green-600 bg-green-50 border-green-200'
      case 'negative':
        return 'text-red-600 bg-red-50 border-red-200'
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200'
    }
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60))
    
    if (diffInHours < 1) {
      return 'Just now'
    } else if (diffInHours < 24) {
      return `${diffInHours}h ago`
    } else if (diffInHours < 48) {
      return 'Yesterday'
    } else {
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
      })
    }
  }

  return (
    <div 
      className="bg-slate-800/30 border border-slate-700 rounded-xl p-4 hover:bg-slate-800/50 hover:border-slate-600 transition-all duration-200 cursor-pointer group"
      onClick={handleClick}
    >
      <div className="flex gap-3">
        {/* Thumbnail */}
        {article.thumbnail && (
          <div className="w-12 h-12 flex-shrink-0">
            <img 
              src={article.thumbnail} 
              alt={article.title}
              className="w-full h-full object-cover rounded-lg"
              onError={(e) => {
                e.target.style.display = 'none'
              }}
            />
          </div>
        )}
        
        {/* Content */}
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-sm text-white line-clamp-2 group-hover:text-blue-400 transition-colors mb-2">
            {article.title}
          </h4>
          
          {article.summary && (
            <p className="text-xs text-slate-400 line-clamp-2 mb-3">
              {article.summary}
            </p>
          )}
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Clock className="h-3 w-3" />
              <span>{formatDate(article.publishedAt)}</span>
              
              {article.source && (
                <>
                  <span>•</span>
                  <span className="font-medium text-slate-400">{article.source}</span>
                </>
              )}
            </div>
            
            <div className="flex items-center gap-2">
              {/* Sentiment indicator */}
              {article.sentiment && (
                <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                  article.sentiment === 'positive' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                  article.sentiment === 'negative' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                  'bg-slate-500/20 text-slate-400 border border-slate-500/30'
                }`}>
                  {getSentimentIcon(article.sentiment)}
                  <span className="capitalize">{article.sentiment}</span>
                </div>
              )}
              
              <ExternalLink className="h-3 w-3 text-slate-500 group-hover:text-blue-400 transition-colors" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Main NewsSection component
function NewsSection({ 
  ticker, 
  maxArticles = 10, 
  refreshInterval = 30 * 60 * 1000, // 30 minutes
  onArticleClick,
  className = ""
}) {
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [showAll, setShowAll] = useState(false)
  
  const { 
    data: newsData, 
    isLoading, 
    error, 
    refetch 
  } = useCompanyNews(ticker, {
    limit: maxArticles,
    staleTime: refreshInterval,
    enabled: !!ticker
  })

  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      await refetch()
    } finally {
      setIsRefreshing(false)
    }
  }

  const articles = newsData?.articles || []

  return (
    <div className={`h-full flex flex-col ${className}`}>
      <div className="flex items-center justify-between p-4 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
          <h3 className="text-white font-medium">
            Company News
            {ticker && (
              <span className="text-xs text-slate-400 ml-2 bg-slate-800 px-2 py-1 rounded-full">
                {ticker}
              </span>
            )}
          </h3>
        </div>
        
        <div className="flex items-center gap-2">
          {newsData?.lastUpdated && (
            <span className="text-xs text-slate-500">
              {new Date(newsData.lastUpdated).toLocaleTimeString()}
            </span>
          )}
          
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing}
            className="h-8 w-8 p-0 text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <RefreshCw className={`h-4 w-4 ${(isLoading || isRefreshing) ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>
      
      <div className="flex-1 p-4 overflow-hidden">
        {/* Loading State */}
        {isLoading && (
          <div className="space-y-3">
            {[...Array(3)].map((_, index) => (
              <div key={index} className="bg-slate-800/30 rounded-xl p-4 animate-pulse">
                <div className="flex gap-3">
                  <div className="w-12 h-12 bg-slate-700 rounded-lg flex-shrink-0"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-slate-700 rounded w-3/4"></div>
                    <div className="h-2 bg-slate-700 rounded w-full"></div>
                    <div className="h-2 bg-slate-700 rounded w-2/3"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {error && !isLoading && (
          <div className="text-center py-8">
            <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
              <TrendingDown className="h-6 w-6 text-red-400" />
            </div>
            <p className="font-medium text-red-400 mb-2">Failed to load news</p>
            <p className="text-sm text-slate-500 mb-4">
              {error.message || 'Unable to fetch news articles'}
            </p>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleRefresh}
              className="border-slate-600 text-slate-300 hover:bg-slate-800"
            >
              Try Again
            </Button>
          </div>
        )}

        {/* No Data State */}
        {!isLoading && !error && articles.length === 0 && (
          <div className="text-center py-8">
            <div className="w-12 h-12 bg-slate-700/50 rounded-full flex items-center justify-center mx-auto mb-3">
              <Clock className="h-6 w-6 text-slate-400" />
            </div>
            <p className="font-medium text-slate-300 mb-2">No recent news</p>
            <p className="text-sm text-slate-500">
              {ticker ? `No recent news articles found for ${ticker}` : 'Select a company to view news'}
            </p>
          </div>
        )}

        {/* Articles List */}
        {!isLoading && !error && articles.length > 0 && (
          <div className="h-full flex flex-col">
            <div className={`space-y-3 ${showAll ? 'flex-1 overflow-y-auto' : ''}`}>
              {(showAll ? articles : articles.slice(0, 3)).map((article, index) => (
                <NewsArticle
                  key={`${article.url}-${index}`}
                  article={article}
                  onArticleClick={onArticleClick}
                />
              ))}
            </div>
            
            {/* View More/Less Button */}
            {articles.length > 3 && (
              <div className="text-center pt-4 border-t border-slate-700 mt-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAll(!showAll)}
                  className="text-blue-400 hover:text-blue-300 hover:bg-slate-800"
                >
                  {showAll ? `Show Less` : `View More (${articles.length - 3} more)`}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* News Summary Stats */}
        {!isLoading && !error && articles.length > 0 && (
          <div className="mt-6 pt-4 border-t border-border">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-muted-foreground">News Summary</span>
              <div className="flex items-center gap-4">
                {(() => {
                  const sentimentCounts = articles.reduce((acc, article) => {
                    const sentiment = article.sentiment || 'neutral'
                    acc[sentiment] = (acc[sentiment] || 0) + 1
                    return acc
                  }, {})

                  return (
                    <>
                      {sentimentCounts.positive > 0 && (
                        <div className="flex items-center gap-1 text-green-600">
                          <TrendingUp className="h-3 w-3" />
                          <span>{sentimentCounts.positive}</span>
                        </div>
                      )}
                      {sentimentCounts.negative > 0 && (
                        <div className="flex items-center gap-1 text-red-600">
                          <TrendingDown className="h-3 w-3" />
                          <span>{sentimentCounts.negative}</span>
                        </div>
                      )}
                      {sentimentCounts.neutral > 0 && (
                        <div className="flex items-center gap-1 text-gray-600">
                          <Minus className="h-3 w-3" />
                          <span>{sentimentCounts.neutral}</span>
                        </div>
                      )}
                    </>
                  )
                })()}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default NewsSection