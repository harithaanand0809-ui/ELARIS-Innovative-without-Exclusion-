import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ELARIS React ErrorBoundary Caught]:', error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.reload();
  };

  private handleGoHome = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.href = '/login';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#F8F6FC',
            fontFamily: "'Inter', system-ui, sans-serif",
            padding: '24px',
          }}
        >
          <div
            style={{
              maxWidth: '520px',
              width: '100%',
              backgroundColor: '#FFFFFF',
              borderRadius: '20px',
              padding: '36px',
              border: '1.5px solid #EDE9FE',
              boxShadow: '0 20px 45px rgba(91, 22, 168, 0.12)',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: '#FAF5FF',
                border: '2px solid #D8B4FE',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 18px',
                fontSize: '28px',
              }}
            >
              ⚠️
            </div>

            <h2
              style={{
                fontSize: '1.35rem',
                fontWeight: 800,
                color: '#5B16A8',
                marginBottom: '8px',
              }}
            >
              {this.props.fallbackTitle || 'Dashboard Recovery'}
            </h2>

            <p
              style={{
                fontSize: '0.85rem',
                color: '#64748B',
                lineHeight: 1.5,
                marginBottom: '22px',
              }}
            >
              We encountered a temporary rendering issue while loading dashboard resources. Your data remains safe and synchronized.
            </p>

            <div
              style={{
                display: 'flex',
                gap: '12px',
                justifyContent: 'center',
                marginBottom: '20px',
              }}
            >
              <button
                type="button"
                onClick={this.handleReset}
                style={{
                  background: 'linear-gradient(135deg, #7C18D4 0%, #5B16A8 100%)',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '10px 22px',
                  borderRadius: '999px',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(91, 22, 168, 0.25)',
                }}
              >
                ↻ Reload Dashboard
              </button>

              <button
                type="button"
                onClick={this.handleGoHome}
                style={{
                  background: '#FAF8FF',
                  color: '#5B16A8',
                  border: '1.5px solid #EDE9FE',
                  padding: '10px 20px',
                  borderRadius: '999px',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Return to Login
              </button>
            </div>

            {this.state.error && (
              <details
                style={{
                  textAlign: 'left',
                  background: '#F8FAFC',
                  borderRadius: '10px',
                  padding: '10px 14px',
                  fontSize: '0.74rem',
                  color: '#475569',
                  border: '1px solid #E2E8F0',
                }}
              >
                <summary style={{ cursor: 'pointer', fontWeight: 600, color: '#7C3AED' }}>
                  Technical Diagnostic Details
                </summary>
                <div style={{ marginTop: '8px', fontFamily: 'monospace', wordBreak: 'break-all' }}>
                  <strong>Error:</strong> {this.state.error.toString()}
                </div>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
