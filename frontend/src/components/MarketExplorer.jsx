import React, { useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Input } from './ui/input'
import { Button } from './ui/button'
import { Search, ChevronRight, ChevronDown, Building2, TrendingUp } from 'lucide-react'

// Market categories and companies
const marketCategories = {
  'NIFTY 50': [
    { ticker: 'RELIANCE.NS', name: 'Reliance Industries', sector: 'Energy' },
    { ticker: 'TCS.NS', name: 'Tata Consultancy Services', sector: 'Technology' },
    { ticker: 'HDFCBANK.NS', name: 'HDFC Bank', sector: 'Financial Services' },
    { ticker: 'INFY.NS', name: 'Infosys', sector: 'Technology' },
    { ticker: 'HINDUNILVR.NS', name: 'Hindustan Unilever', sector: 'Consumer Goods' },
    { ticker: 'ICICIBANK.NS', name: 'ICICI Bank', sector: 'Financial Services' },
    { ticker: 'KOTAKBANK.NS', name: 'Kotak Mahindra Bank', sector: 'Financial Services' },
    { ticker: 'BHARTIARTL.NS', name: 'Bharti Airtel', sector: 'Telecommunications' },
    { ticker: 'ITC.NS', name: 'ITC Limited', sector: 'Consumer Goods' },
    { ticker: 'SBIN.NS', name: 'State Bank of India', sector: 'Financial Services' }
  ],
  'Fortune 500': [
    { ticker: 'AAPL', name: 'Apple Inc.', sector: 'Technology' },
    { ticker: 'MSFT', name: 'Microsoft Corporation', sector: 'Technology' },
    { ticker: 'GOOGL', name: 'Alphabet Inc.', sector: 'Technology' },
    { ticker: 'AMZN', name: 'Amazon.com Inc.', sector: 'Consumer Discretionary' },
    { ticker: 'TSLA', name: 'Tesla Inc.', sector: 'Automotive' },
    { ticker: 'META', name: 'Meta Platforms Inc.', sector: 'Technology' },
    { ticker: 'NVDA', name: 'NVIDIA Corporation', sector: 'Technology' },
    { ticker: 'JPM', name: 'JPMorgan Chase & Co.', sector: 'Financial Services' },
    { ticker: 'JNJ', name: 'Johnson & Johnson', sector: 'Healthcare' },
    { ticker: 'V', name: 'Visa Inc.', sector: 'Financial Services' }
  ],
  'Tech Giants': [
    { ticker: 'AAPL', name: 'Apple Inc.', sector: 'Technology' },
    { ticker: 'MSFT', name: 'Microsoft Corporation', sector: 'Technology' },
    { ticker: 'GOOGL', name: 'Alphabet Inc.', sector: 'Technology' },
    { ticker: 'AMZN', name: 'Amazon.com Inc.', sector: 'Technology' },
    { ticker: 'META', name: 'Meta Platforms Inc.', sector: 'Technology' },
    { ticker: 'NFLX', name: 'Netflix Inc.', sector: 'Technology' },
    { ticker: 'NVDA', name: 'NVIDIA Corporation', sector: 'Technology' },
    { ticker: 'CRM', name: 'Salesforce Inc.', sector: 'Technology' },
    { ticker: 'ORCL', name: 'Oracle Corporation', sector: 'Technology' },
    { ticker: 'ADBE', name: 'Adobe Inc.', sector: 'Technology' }
  ]
}

function MarketExplorer({ selectedCompany, onCompanySelect }) {
  const [searchTerm, setSearchTerm] = useState('')
  const [expandedCategories, setExpandedCategories] = useState(['Fortune 500'])
  const [showRecommendations, setShowRecommendations] = useState(false)

  // Get all companies for search
  const allCompanies = useMemo(() => {
    const companies = Object.values(marketCategories).flat()
    // Remove duplicates based on ticker
    const uniqueCompanies = companies.filter((company, index, self) => 
      index === self.findIndex(c => c.ticker === company.ticker)
    )
    return uniqueCompanies
  }, [])

  // Filter companies based on search term
  const searchRecommendations = useMemo(() => {
    if (!searchTerm.trim()) return []
    
    return allCompanies
      .filter(company => 
        company.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        company.ticker.toLowerCase().includes(searchTerm.toLowerCase()) ||
        company.sector.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .slice(0, 8) // Limit to 8 recommendations
  }, [searchTerm, allCompanies])

  const toggleCategory = (category) => {
    setExpandedCategories(prev => 
      prev.includes(category) 
        ? prev.filter(c => c !== category)
        : [...prev, category]
    )
  }

  const selectCompany = (company) => {
    onCompanySelect(company)
    setSearchTerm('')
    setShowRecommendations(false)
  }

  const handleSearchFocus = () => {
    setShowRecommendations(true)
  }

  const handleSearchBlur = () => {
    // Delay hiding recommendations to allow clicking
    setTimeout(() => setShowRecommendations(false), 200)
  }

  return (
    <div className="h-full flex flex-col">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Building2 className="h-5 w-5" />
          Market Explorer
        </CardTitle>
      </CardHeader>
      
      <CardContent className="flex-1 overflow-hidden flex flex-col">
        {/* Search with Recommendations */}
        <div className="relative mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search companies, tickers, sectors..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onFocus={handleSearchFocus}
              onBlur={handleSearchBlur}
              className="pl-10"
            />
          </div>

          {/* Search Recommendations Dropdown */}
          {showRecommendations && (searchTerm || searchRecommendations.length > 0) && (
            <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-background border border-border rounded-md shadow-lg max-h-64 overflow-y-auto">
              {searchTerm && searchRecommendations.length > 0 ? (
                <>
                  <div className="px-3 py-2 text-xs font-medium text-muted-foreground border-b">
                    Search Results
                  </div>
                  {searchRecommendations.map((company, index) => (
                    <button
                      key={index}
                      className="w-full px-3 py-2 text-left hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground focus:outline-none"
                      onClick={() => selectCompany(company)}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-sm">{company.ticker}</div>
                          <div className="text-xs text-muted-foreground truncate">{company.name}</div>
                        </div>
                        <div className="text-xs text-muted-foreground">{company.sector}</div>
                      </div>
                    </button>
                  ))}
                </>
              ) : searchTerm ? (
                <div className="px-3 py-4 text-sm text-muted-foreground text-center">
                  No companies found for "{searchTerm}"
                </div>
              ) : (
                <>
                  <div className="px-3 py-2 text-xs font-medium text-muted-foreground border-b">
                    Popular Stocks
                  </div>
                  {allCompanies.slice(0, 6).map((company, index) => (
                    <button
                      key={index}
                      className="w-full px-3 py-2 text-left hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground focus:outline-none"
                      onClick={() => selectCompany(company)}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-sm">{company.ticker}</div>
                          <div className="text-xs text-muted-foreground truncate">{company.name}</div>
                        </div>
                        <TrendingUp className="h-3 w-3 text-green-500" />
                      </div>
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>

        {/* Categories */}
        <div className="flex-1 overflow-y-auto space-y-2">
          {Object.entries(marketCategories).map(([category, companies]) => (
            <div key={category}>
              <Button
                variant="ghost"
                className="w-full justify-between p-2 h-auto font-medium"
                onClick={() => toggleCategory(category)}
              >
                <span>{category}</span>
                {expandedCategories.includes(category) ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </Button>
              
              {expandedCategories.includes(category) && (
                <div className="ml-2 space-y-1">
                  {companies.map((company, index) => (
                    <Button
                      key={index}
                      variant="ghost"
                      className={`w-full justify-start text-left h-auto p-2 ${
                        selectedCompany?.ticker === company.ticker ? 'bg-accent text-accent-foreground' : ''
                      }`}
                      onClick={() => selectCompany(company)}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm">{company.ticker}</div>
                        <div className="text-xs text-muted-foreground truncate">{company.name}</div>
                        <div className="text-xs text-muted-foreground">{company.sector}</div>
                      </div>
                    </Button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Selected Company Summary */}
        {selectedCompany && (
          <div className="mt-4 p-3 bg-accent/50 rounded-lg border-t">
            <div className="text-sm font-medium">{selectedCompany.ticker}</div>
            <div className="text-xs text-muted-foreground truncate">{selectedCompany.name}</div>
            <div className="text-xs text-muted-foreground">{selectedCompany.sector}</div>
          </div>
        )}
      </CardContent>
    </div>
  )
}

export default MarketExplorer