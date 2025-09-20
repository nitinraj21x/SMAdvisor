import React from 'react'

// Base skeleton component
export function Skeleton({ className = "", ...props }) {
  return (
    <div 
      className={`animate-pulse bg-muted rounded ${className}`} 
      {...props} 
    />
  )
}

// Chart loading skeleton
export function ChartSkeleton({ className = "" }) {
  return (
    <div className={`w-full h-full ${className}`}>
      {/* Chart header */}
      <div className="flex items-center justify-between mb-4">
        <Skeleton className="h-6 w-48" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-4 rounded-full" />
          <Skeleton className="h-4 w-24" />
        </div>
      </div>
      
      {/* Chart area */}
      <div className="relative h-64 bg-muted rounded-lg mb-4">
        <Skeleton className="absolute inset-4" />
        
        {/* Simulated chart lines */}
        <div className="absolute inset-4 flex items-end justify-between">
          {[...Array(12)].map((_, i) => (
            <Skeleton 
              key={i} 
              className="w-2" 
              style={{ height: `${Math.random() * 80 + 20}%` }}
            />
          ))}
        </div>
      </div>
      
      {/* Chart legend */}
      <div className="flex items-center justify-center gap-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex items-center gap-2">
            <Skeleton className="w-3 h-3 rounded-full" />
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </div>
    </div>
  )
}

// Metrics grid skeleton
export function MetricsGridSkeleton({ columns = 4, className = "" }) {
  return (
    <div className={`grid gap-4 ${columns === 5 ? 'grid-cols-5' : 'grid-cols-4'} ${className}`}>
      {[...Array(columns)].map((_, i) => (
        <div key={i} className="border border-border rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <Skeleton className="h-4 w-4" />
            <Skeleton className="h-4 w-20" />
          </div>
          <Skeleton className="h-8 w-16" />
        </div>
      ))}
    </div>
  )
}

// News article skeleton
export function NewsArticleSkeleton({ className = "" }) {
  return (
    <div className={`border border-border rounded-lg p-4 ${className}`}>
      <div className="flex gap-3">
        <Skeleton className="w-16 h-16 rounded-lg flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-2/3" />
          <div className="flex items-center gap-2 mt-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
      </div>
    </div>
  )
}

// News section skeleton
export function NewsSectionSkeleton({ articles = 5, className = "" }) {
  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-8 w-8 rounded" />
      </div>
      
      {[...Array(articles)].map((_, i) => (
        <NewsArticleSkeleton key={i} />
      ))}
    </div>
  )
}

// Strategy selector skeleton
export function StrategySelectorSkeleton({ strategies = 3, className = "" }) {
  return (
    <div className={`space-y-4 ${className}`}>
      <div>
        <Skeleton className="h-6 w-40 mb-2" />
        <Skeleton className="h-4 w-64 mb-4" />
      </div>

      <div className="space-y-3">
        <Skeleton className="h-4 w-32 mb-3" />
        
        {[...Array(strategies)].map((_, i) => (
          <div key={i} className="border border-border rounded-lg p-3">
            <div className="flex items-start gap-3">
              <Skeleton className="h-4 w-4 mt-1" />
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-4" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-5 w-12 rounded-full" />
                </div>
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// Company details modal skeleton
export function CompanyDetailsModalSkeleton({ className = "" }) {
  return (
    <div className={`space-y-6 ${className}`}>
      {/* Basic info section */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Skeleton className="h-5 w-5" />
          <Skeleton className="h-6 w-48" />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i}>
                <Skeleton className="h-4 w-24 mb-1" />
                <Skeleton className="h-5 w-32" />
              </div>
            ))}
          </div>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i}>
                <Skeleton className="h-4 w-20 mb-1" />
                <Skeleton className="h-5 w-28" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Financial ratios */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Skeleton className="h-5 w-5" />
          <Skeleton className="h-6 w-40" />
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="border border-border rounded-lg p-4">
              <Skeleton className="h-4 w-16 mb-1" />
              <Skeleton className="h-8 w-12" />
            </div>
          ))}
        </div>
      </div>

      {/* Table skeleton */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Skeleton className="h-5 w-5" />
          <Skeleton className="h-6 w-36" />
        </div>
        
        <div className="space-y-2">
          {/* Table header */}
          <div className="grid grid-cols-6 gap-2 p-2 bg-muted rounded">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-4" />
            ))}
          </div>
          
          {/* Table rows */}
          {[...Array(4)].map((_, i) => (
            <div key={i} className="grid grid-cols-6 gap-2 p-2">
              {[...Array(6)].map((_, j) => (
                <Skeleton key={j} className="h-4" />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// Fullscreen chart skeleton
export function FullscreenChartSkeleton({ className = "" }) {
  return (
    <div className={`h-full flex ${className}`}>
      {/* Sidebar skeleton */}
      <div className="w-80 border-r border-border bg-muted/30 p-4">
        <StrategySelectorSkeleton />
      </div>

      {/* Chart area skeleton */}
      <div className="flex-1 p-4">
        <div className="h-full bg-background rounded-lg border border-border p-4">
          <ChartSkeleton />
        </div>
      </div>
    </div>
  )
}

// Loading spinner component
export function LoadingSpinner({ size = "md", className = "" }) {
  const sizeClasses = {
    sm: "h-4 w-4",
    md: "h-6 w-6", 
    lg: "h-8 w-8",
    xl: "h-12 w-12"
  }

  return (
    <div className={`animate-spin rounded-full border-2 border-primary border-t-transparent ${sizeClasses[size]} ${className}`} />
  )
}

// Loading overlay component
export function LoadingOverlay({ message = "Loading...", className = "" }) {
  return (
    <div className={`absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-10 ${className}`}>
      <div className="text-center">
        <LoadingSpinner size="lg" className="mx-auto mb-4" />
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
    </div>
  )
}

// Progressive loading component
export function ProgressiveLoader({ 
  isLoading, 
  error, 
  children, 
  skeleton: SkeletonComponent,
  errorFallback: ErrorFallback,
  className = ""
}) {
  if (error) {
    if (ErrorFallback) {
      return <ErrorFallback error={error} />
    }
    
    return (
      <div className={`text-center py-8 ${className}`}>
        <div className="text-red-600 mb-2">
          <AlertTriangle className="h-8 w-8 mx-auto mb-2" />
          <p className="font-medium">Failed to load</p>
        </div>
        <p className="text-sm text-muted-foreground">
          {error.message || 'An error occurred while loading the content'}
        </p>
      </div>
    )
  }

  if (isLoading) {
    return SkeletonComponent ? <SkeletonComponent className={className} /> : (
      <div className={`text-center py-8 ${className}`}>
        <LoadingSpinner size="lg" className="mx-auto mb-4" />
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    )
  }

  return children
}