import { Component } from 'react'

class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, errorMessage: '' }
    this.handleReset = this.handleReset.bind(this)
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    }
  }

  handleReset() {
    this.setState({ hasError: false, errorMessage: '' })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="app-shell">
          <main className="dashboard-main">
            <section className="error-banner" role="alert">
              <div className="error-banner-content">
                <div>
                  <h1 className="error-banner-title">NetCheck encountered an error</h1>
                  <p className="error-banner-message">{this.state.errorMessage}</p>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={this.handleReset}
              >
                Reload dashboard
              </button>
            </section>
          </main>
        </div>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
