import React, { ReactNode, ErrorInfo } from 'react'
import { AlertTriangle, RefreshCw, Home } from 'lucide-react'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { ErrorBoundaryState } from '../types'

interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: React.ComponentType<FallbackProps>
  showDetails?: boolean
}

interface FallbackProps {
  error: Error | null
  errorInfo: ErrorInfo | null
  onRetry: () => void
  retryCount: number
}

interface ErrorBoundaryStateInternal extends ErrorBoundaryState {
  retryCount: number
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryStateInternal> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { 
      hasError: false, 
      error: undefined, 
      errorInfo: undefined,
      retryCount: 0
    }
  }

  static getDerivedStateFromError(_error: Error): Partial<ErrorBoundaryStateInternal> {
    // Update state so the next render will show the fallback UI
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // Log the error to console and potentially to an error reporting service
    console.error('ErrorBoundary caught an error:', error, errorInfo)
    
    this.setState({
      error: error,
      errorInfo: errorInfo
    })

    // Report to error tracking service if available
    if ((window as any).reportError) {
      (window as any).reportError(error, errorInfo)
    }
  }

  handleRetry = (): void => {
    this.setState(prevState => ({
      hasError: false,
      error: undefined,
      errorInfo: undefined,
      retryCount: prevState.retryCount + 1
    }))
  }

  handleGoHome = (): void => {
    window.location.href = '/'
  }

  render(): ReactNode {
    if (this.state.hasError) {
      const { fallback: Fallback, showDetails = false } = this.props
      
      // Use custom fallback if provided
      if (Fallback) {
        return (
          <Fallback 
            error={this.state.error || null}
            errorInfo={this.state.errorInfo || null}
            onRetry={this.handleRetry}
            retryCount={this.state.retryCount}
          />
        )
      }

      // Default error UI
      return (
        <div className="min-h-[400px] flex items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 p-3 bg-red-100 rounded-full w-fit">
                <AlertTriangle className="h-8 w-8 text-red-600" />
              </div>
              <CardTitle className="text-xl text-red-600">Something went wrong</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground text-center">
                An unexpected error occurred while loading this component. 
                {this.state.retryCount > 0 && ` (Retry attempt: ${this.state.retryCount})`}
              </p>

              {showDetails && this.state.error && (
                <div className="p-3 bg-muted rounded-lg">
                  <details className="text-xs">
                    <summary className="cursor-pointer font-medium mb-2">
                      Error Details
                    </summary>
                    <div className="space-y-2">
                      <div>
                        <strong>Error:</strong> {this.state.error.toString()}
                      </div>
                      {this.state.errorInfo && (
                        <div>
                          <strong>Stack Trace:</strong>
                          <pre className="mt-1 text-xs overflow-auto max-h-32">
                            {this.state.errorInfo.componentStack}
                          </pre>
                        </div>
                      )}
                    </div>
                  </details>
                </div>
              )}

              <div className="flex gap-2 justify-center">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={this.handleRetry}
                  className="flex items-center gap-2"
                >
                  <RefreshCw className="h-4 w-4" />
                  Try Again
                </Button>
                
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={this.handleGoHome}
                  className="flex items-center gap-2"
                >
                  <Home className="h-4 w-4" />
                  Go Home
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )
    }

    return this.props.children
  }
}

// Chart-specific error boundary
interface ChartErrorBoundaryProps {
  children: ReactNode
}

interface ChartErrorBoundaryState {
  hasError: boolean
}

export class ChartErrorBoundary extends React.Component<ChartErrorBoundaryProps, ChartErrorBoundaryState> {
  constructor(props: ChartErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(_error: Error): ChartErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Chart error:', error, errorInfo)
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="h-full flex items-center justify-center">
          <div className="text-center">
            <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-red-600 mb-2">Chart Error</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Unable to render the chart. Please try refreshing the page.
            </p>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => window.location.reload()}
              className="flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh Page
            </Button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

// Modal-specific error boundary
interface ModalErrorBoundaryProps {
  children: ReactNode
  onClose?: () => void
}

interface ModalErrorBoundaryState {
  hasError: boolean
}

export class ModalErrorBoundary extends React.Component<ModalErrorBoundaryProps, ModalErrorBoundaryState> {
  constructor(props: ModalErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(_error: Error): ModalErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Modal error:', error, errorInfo)
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="p-6 text-center">
          <AlertTriangle className="h-8 w-8 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-red-600 mb-2">Content Error</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Unable to load the content. Please close and try again.
          </p>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={this.props.onClose}
          >
            Close
          </Button>
        </div>
      )
    }

    return this.props.children
  }
}

// Hook for error reporting
interface ErrorHandler {
  reportError: (error: Error, context?: Record<string, any>) => void
}

export const useErrorHandler = (): ErrorHandler => {
  const reportError = (error: Error, context: Record<string, any> = {}): void => {
    console.error('Error reported:', error, context)
    
    // Report to error tracking service if available
    if ((window as any).reportError) {
      (window as any).reportError(error, context)
    }
  }

  return { reportError }
}

export default ErrorBoundary