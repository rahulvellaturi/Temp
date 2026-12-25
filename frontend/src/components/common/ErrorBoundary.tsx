import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, Bug } from 'lucide-react';
import Button from './Button';
import Card from './Card';
import './ErrorBoundary.css';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  showDetails?: boolean;
  level?: 'page' | 'component' | 'critical';
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  eventId: string | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      eventId: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const eventId = this.generateEventId();
    
    this.setState({
      error,
      errorInfo,
      eventId,
    });

    // Log error to console in development
    if (process.env.NODE_ENV === 'development') {
      console.group('🚨 Error Boundary Caught Error');
      console.error('Error:', error);
      console.error('Error Info:', errorInfo);
      console.error('Event ID:', eventId);
      console.groupEnd();
    }

    // Log to external service in production
    this.logError(error, errorInfo, eventId);

    // Call custom error handler
    this.props.onError?.(error, errorInfo);
  }

  private generateEventId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private logError(error: Error, errorInfo: ErrorInfo, eventId: string) {
    const errorData = {
      eventId,
      message: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href,
      level: this.props.level || 'component',
    };

    // Log to external service (e.g., Sentry, LogRocket, etc.)
    if (process.env.NODE_ENV === 'production') {
      // Example: Sentry.captureException(error, { extra: errorData });
      console.error('Error logged:', errorData);
    }

    // Store in localStorage for debugging
    try {
      const existingErrors = JSON.parse(localStorage.getItem('app_errors') || '[]');
      existingErrors.push(errorData);
      // Keep only last 10 errors
      const recentErrors = existingErrors.slice(-10);
      localStorage.setItem('app_errors', JSON.stringify(recentErrors));
    } catch (e) {
      console.error('Failed to store error in localStorage:', e);
    }
  }

  private handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      eventId: null,
    });
  };

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.href = '/';
  };

  private handleReportBug = () => {
    const { error, errorInfo, eventId } = this.state;
    const subject = `Bug Report - ${error?.message}`;
    const body = `
Event ID: ${eventId}
Error: ${error?.message}
Stack: ${error?.stack}
Component Stack: ${errorInfo?.componentStack}
URL: ${window.location.href}
User Agent: ${navigator.userAgent}
Timestamp: ${new Date().toISOString()}
    `.trim();
    
    const mailtoLink = `mailto:support@assureme.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(mailtoLink);
  };

  render() {
    const { hasError, error, errorInfo, eventId } = this.state;
    const { children, fallback, showDetails = false, level = 'component' } = this.props;

    if (hasError) {
      // Use custom fallback if provided
      if (fallback) {
        return fallback;
      }

      // Different UI based on error level
      if (level === 'critical') {
        return (
          <div className="error-boundary-div">
            <Card className="error-boundary-card">
              <div className="error-boundary-div-2">
                <AlertTriangle className="error-boundary-alert-triangle" />
                <h1 className="error-boundary-h1">
                  Critical Error
                </h1>
                <p className="error-boundary-p">
                  The application encountered a critical error and needs to be reloaded.
                </p>
                {eventId && (
                  <p className="error-boundary-p-2">
                    Error ID: {eventId}
                  </p>
                )}
              </div>

              <div className="error-boundary-div-3">
                <Button onClick={this.handleReload} className="error-boundary-button" size="lg">
                  <RefreshCw className="error-boundary-refresh-cw" />
                  Reload Application
                </Button>
                
                <Button 
                  onClick={this.handleReportBug} 
                  variant="outline" 
                  className="error-boundary-button"
                >
                  <Bug className="error-boundary-refresh-cw" />
                  Report Bug
                </Button>
              </div>
            </Card>
          </div>
        );
      }

      if (level === 'page') {
        return (
          <div className="error-boundary-div-4">
            <Card className="error-boundary-card-2">
              <div className="error-boundary-div-2">
                <AlertTriangle className="error-boundary-alert-triangle-2" />
                <h2 className="error-boundary-h2">
                  Page Error
                </h2>
                <p className="error-boundary-p">
                  This page encountered an error. Please try again or go back to the home page.
                </p>
                {eventId && (
                  <p className="error-boundary-p-2">
                    Error ID: {eventId}
                  </p>
                )}
              </div>

              <div className="error-boundary-div-5">
                <Button onClick={this.handleRetry} className="error-boundary-button">
                  <RefreshCw className="error-boundary-refresh-cw" />
                  Try Again
                </Button>
                
                <Button 
                  onClick={this.handleGoHome} 
                  variant="outline" 
                  className="error-boundary-button"
                >
                  <Home className="error-boundary-refresh-cw" />
                  Go Home
                </Button>
              </div>

              {showDetails && process.env.NODE_ENV === 'development' && (
                <details className="error-boundary-details">
                  <summary className="error-boundary-summary">
                    Error Details (Development)
                  </summary>
                  <div className="error-boundary-div-6">
                    <pre className="error-boundary-pre">
                      {error?.stack}
                    </pre>
                    {errorInfo && (
                      <pre className="error-boundary-pre-2">
                        {errorInfo.componentStack}
                      </pre>
                    )}
                  </div>
                </details>
              )}
            </Card>
          </div>
        );
      }

      // Component level error (default)
      return (
        <div className="error-boundary-div-7">
          <div className="error-boundary-div-8">
            <AlertTriangle className="error-boundary-alert-triangle-3" />
            <h3 className="error-boundary-h3">
              Component Error
            </h3>
          </div>
          <p className="error-boundary-p-3">
            This component encountered an error and couldn't render properly.
          </p>
          {eventId && (
            <p className="error-boundary-p-4">
              Error ID: {eventId}
            </p>
          )}
          <div className="error-boundary-div-9">
            <Button 
              onClick={this.handleRetry} 
              size="sm" 
              variant="outline"
              className="error-boundary-button-2"
            >
              <RefreshCw className="error-boundary-refresh-cw-2" />
              Retry
            </Button>
          </div>
        </div>
      );
    }

    return children;
  }
}

export default ErrorBoundary;