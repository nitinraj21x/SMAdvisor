import React, { useState, useEffect, useCallback } from 'react'
import { X, Building2, TrendingUp, TrendingDown, DollarSign, BarChart3, Users, Globe, Download } from 'lucide-react'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { useCompanyDetails } from '../hooks/useEnhancedStockData'

// Tab navigation component
function TabNavigation({ tabs, activeTab, onTabChange }) {
  return (
    <div className="flex border-b border-border">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onTabChange(tab.id)}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === tab.id
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground'
          }`}
        >
          <div className="flex items-center gap-2">
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </div>
        </button>
      ))}
    </div>
  )
}

// Loading skeleton for modal content
function ModalSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-muted rounded-lg p-4 animate-pulse">
            <div className="h-4 bg-muted-foreground/20 rounded mb-2"></div>
            <div className="h-6 bg-muted-foreground/20 rounded"></div>
          </div>
        ))}
      </div>
      <div className="h-64 bg-muted rounded-lg animate-pulse"></div>
    </div>
  )
}

// Overview tab content
function OverviewTab({ companyData, ticker }) {
  if (!companyData) return <ModalSkeleton />

  const { basicInfo, financialRatios } = companyData

  return (
    <div className="space-y-6">
      {/* Basic Information */}
      <div>
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Building2 className="h-5 w-5" />
          Company Information
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Company Name</label>
              <p className="text-lg font-semibold">{basicInfo?.name || ticker}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Sector</label>
              <p>{basicInfo?.sector || 'N/A'}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Industry</label>
              <p>{basicInfo?.industry || 'N/A'}</p>
            </div>
          </div>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Market Cap</label>
              <p className="text-lg font-semibold">
                {basicInfo?.marketCap ? `$${(basicInfo.marketCap / 1e9).toFixed(2)}B` : 'N/A'}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Employees</label>
              <p>{basicInfo?.employees ? basicInfo.employees.toLocaleString() : 'N/A'}</p>
            </div>
            {basicInfo?.website && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Website</label>
                <a 
                  href={basicInfo.website} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-primary hover:underline"
                >
                  <Globe className="h-4 w-4" />
                  Visit Website
                </a>
              </div>
            )}
          </div>
        </div>
        
        {basicInfo?.description && (
          <div className="mt-4">
            <label className="text-sm font-medium text-muted-foreground">Description</label>
            <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
              {basicInfo.description}
            </p>
          </div>
        )}
      </div>

      {/* Key Financial Ratios */}
      {financialRatios && (
        <div>
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Key Financial Ratios
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="text-sm text-muted-foreground mb-1">P/E Ratio</div>
                <div className="text-2xl font-bold">{financialRatios.pe?.toFixed(2) || 'N/A'}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-sm text-muted-foreground mb-1">P/B Ratio</div>
                <div className="text-2xl font-bold">{financialRatios.pb?.toFixed(2) || 'N/A'}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-sm text-muted-foreground mb-1">ROE</div>
                <div className="text-2xl font-bold">
                  {financialRatios.roe ? `${(financialRatios.roe * 100).toFixed(1)}%` : 'N/A'}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-sm text-muted-foreground mb-1">Debt/Equity</div>
                <div className="text-2xl font-bold">{financialRatios.debt_to_equity?.toFixed(2) || 'N/A'}</div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}

// Financials tab content
function FinancialsTab({ companyData }) {
  if (!companyData) return <ModalSkeleton />

  const { balanceSheet, incomeStatement, cashFlow } = companyData

  return (
    <div className="space-y-6">
      {/* Income Statement */}
      {incomeStatement && incomeStatement.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Income Statement
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-border">
              <thead>
                <tr className="bg-muted">
                  <th className="border border-border p-2 text-left">Period</th>
                  <th className="border border-border p-2 text-right">Revenue</th>
                  <th className="border border-border p-2 text-right">Gross Profit</th>
                  <th className="border border-border p-2 text-right">Operating Income</th>
                  <th className="border border-border p-2 text-right">Net Income</th>
                  <th className="border border-border p-2 text-right">EPS</th>
                </tr>
              </thead>
              <tbody>
                {incomeStatement.slice(0, 5).map((item, index) => (
                  <tr key={index} className="hover:bg-muted/50">
                    <td className="border border-border p-2 font-medium">{item.period}</td>
                    <td className="border border-border p-2 text-right">
                      ${(item.revenue / 1e9).toFixed(2)}B
                    </td>
                    <td className="border border-border p-2 text-right">
                      ${(item.grossProfit / 1e9).toFixed(2)}B
                    </td>
                    <td className="border border-border p-2 text-right">
                      ${(item.operatingIncome / 1e9).toFixed(2)}B
                    </td>
                    <td className="border border-border p-2 text-right">
                      ${(item.netIncome / 1e9).toFixed(2)}B
                    </td>
                    <td className="border border-border p-2 text-right">
                      ${item.eps?.toFixed(2) || 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Balance Sheet */}
      {balanceSheet && balanceSheet.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Balance Sheet
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-border">
              <thead>
                <tr className="bg-muted">
                  <th className="border border-border p-2 text-left">Period</th>
                  <th className="border border-border p-2 text-right">Total Assets</th>
                  <th className="border border-border p-2 text-right">Total Liabilities</th>
                  <th className="border border-border p-2 text-right">Total Equity</th>
                  <th className="border border-border p-2 text-right">Cash</th>
                  <th className="border border-border p-2 text-right">Debt</th>
                </tr>
              </thead>
              <tbody>
                {balanceSheet.slice(0, 5).map((item, index) => (
                  <tr key={index} className="hover:bg-muted/50">
                    <td className="border border-border p-2 font-medium">{item.period}</td>
                    <td className="border border-border p-2 text-right">
                      ${(item.totalAssets / 1e9).toFixed(2)}B
                    </td>
                    <td className="border border-border p-2 text-right">
                      ${(item.totalLiabilities / 1e9).toFixed(2)}B
                    </td>
                    <td className="border border-border p-2 text-right">
                      ${(item.totalEquity / 1e9).toFixed(2)}B
                    </td>
                    <td className="border border-border p-2 text-right">
                      ${(item.cash / 1e9).toFixed(2)}B
                    </td>
                    <td className="border border-border p-2 text-right">
                      ${(item.debt / 1e9).toFixed(2)}B
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Cash Flow */}
      {cashFlow && cashFlow.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Cash Flow Statement
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-border">
              <thead>
                <tr className="bg-muted">
                  <th className="border border-border p-2 text-left">Period</th>
                  <th className="border border-border p-2 text-right">Operating CF</th>
                  <th className="border border-border p-2 text-right">Investing CF</th>
                  <th className="border border-border p-2 text-right">Financing CF</th>
                  <th className="border border-border p-2 text-right">Free CF</th>
                  <th className="border border-border p-2 text-right">CapEx</th>
                </tr>
              </thead>
              <tbody>
                {cashFlow.slice(0, 5).map((item, index) => (
                  <tr key={index} className="hover:bg-muted/50">
                    <td className="border border-border p-2 font-medium">{item.period}</td>
                    <td className="border border-border p-2 text-right">
                      ${(item.operatingCashFlow / 1e9).toFixed(2)}B
                    </td>
                    <td className="border border-border p-2 text-right">
                      ${(item.investingCashFlow / 1e9).toFixed(2)}B
                    </td>
                    <td className="border border-border p-2 text-right">
                      ${(item.financingCashFlow / 1e9).toFixed(2)}B
                    </td>
                    <td className="border border-border p-2 text-right">
                      ${(item.freeCashFlow / 1e9).toFixed(2)}B
                    </td>
                    <td className="border border-border p-2 text-right">
                      ${(item.capex / 1e9).toFixed(2)}B
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

// Ownership tab content
function OwnershipTab({ companyData }) {
  if (!companyData) return <ModalSkeleton />

  const { shareholding } = companyData

  return (
    <div className="space-y-6">
      {shareholding && shareholding.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Users className="h-5 w-5" />
            Shareholding Pattern
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Shareholding Table */}
            <div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-border">
                  <thead>
                    <tr className="bg-muted">
                      <th className="border border-border p-2 text-left">Category</th>
                      <th className="border border-border p-2 text-right">Percentage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shareholding.map((item, index) => (
                      <tr key={index} className="hover:bg-muted/50">
                        <td className="border border-border p-2">{item.category || item.holder}</td>
                        <td className="border border-border p-2 text-right font-medium">
                          {(item.percent || item.percentage)?.toFixed(2)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Visual representation */}
            <div>
              <h4 className="font-medium mb-3">Ownership Distribution</h4>
              <div className="space-y-2">
                {shareholding.slice(0, 6).map((item, index) => {
                  const percentage = item.percent || item.percentage || 0
                  return (
                    <div key={index} className="flex items-center gap-3">
                      <div className="w-24 text-sm truncate">{item.category || item.holder}</div>
                      <div className="flex-1 bg-muted rounded-full h-2">
                        <div 
                          className="bg-primary h-2 rounded-full transition-all duration-300"
                          style={{ width: `${Math.min(percentage, 100)}%` }}
                        ></div>
                      </div>
                      <div className="w-12 text-sm text-right font-medium">
                        {percentage.toFixed(1)}%
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// Main CompanyDetailsModal component
function CompanyDetailsModal({ isOpen, onClose, ticker }) {
  const [activeTab, setActiveTab] = useState('overview')

  // Fetch company details
  const { data: companyData, isLoading, error } = useCompanyDetails(ticker, {
    enabled: isOpen && !!ticker
  })

  // Handle escape key press
  const handleEscapeKey = useCallback((event) => {
    if (event.key === 'Escape') {
      onClose()
    }
  }, [onClose])

  // Handle outside click
  const handleBackdropClick = useCallback((event) => {
    if (event.target === event.currentTarget) {
      onClose()
    }
  }, [onClose])

  // Add/remove event listeners
  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleEscapeKey)
      document.body.style.overflow = 'hidden'
      
      return () => {
        document.removeEventListener('keydown', handleEscapeKey)
        document.body.style.overflow = 'unset'
      }
    }
  }, [isOpen, handleEscapeKey])

  // Reset tab when modal opens
  useEffect(() => {
    if (isOpen) {
      setActiveTab('overview')
    }
  }, [isOpen])

  if (!isOpen) return null

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Building2 },
    { id: 'financials', label: 'Financials', icon: BarChart3 },
    { id: 'ownership', label: 'Ownership', icon: Users }
  ]

  const handleExportData = () => {
    if (companyData) {
      const dataStr = JSON.stringify(companyData, null, 2)
      const dataBlob = new Blob([dataStr], { type: 'application/json' })
      const url = URL.createObjectURL(dataBlob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${ticker}_company_details.json`
      link.click()
      URL.revokeObjectURL(url)
    }
  }

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={handleBackdropClick}
    >
      <div 
        className="bg-background rounded-lg shadow-2xl w-full h-full max-w-6xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div>
            <h2 className="text-2xl font-bold">{ticker} - Company Details</h2>
            <p className="text-sm text-muted-foreground">
              Comprehensive financial information and analysis
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportData}
              disabled={!companyData}
              className="flex items-center gap-2"
            >
              <Download className="h-4 w-4" />
              Export
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="px-6">
          <TabNavigation 
            tabs={tabs} 
            activeTab={activeTab} 
            onTabChange={setActiveTab} 
          />
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
          {error && (
            <div className="text-center py-8">
              <div className="text-red-600 mb-2">
                <TrendingDown className="h-8 w-8 mx-auto mb-2" />
                <p className="font-medium">Failed to load company details</p>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                {error.message || 'Unable to fetch company information'}
              </p>
              <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
                Retry
              </Button>
            </div>
          )}

          {!error && (
            <>
              {activeTab === 'overview' && (
                <OverviewTab companyData={companyData} ticker={ticker} />
              )}
              {activeTab === 'financials' && (
                <FinancialsTab companyData={companyData} />
              )}
              {activeTab === 'ownership' && (
                <OwnershipTab companyData={companyData} />
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-border p-4">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <div>
              {companyData?.lastUpdated && (
                <span>Last updated: {new Date(companyData.lastUpdated).toLocaleString()}</span>
              )}
            </div>
            <Button variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CompanyDetailsModal