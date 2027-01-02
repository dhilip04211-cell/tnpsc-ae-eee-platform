import React from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error in this view.'
    };
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught error:', error, info?.componentStack || '');
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  handleReloadSection = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="panel-card error-boundary-card" role="alert">
        <div className="error-boundary-icon">
          <AlertTriangle size={28} />
        </div>
        <h2>Something went wrong in this section</h2>
        <p className="muted-text">
          {this.state.errorMessage || 'A temporary display error interrupted this page.'}
        </p>
        <div className="error-boundary-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={this.handleReloadSection}
          >
            <RotateCcw size={15} /> Reload Section
          </button>
          <a href="/" className="btn btn-secondary">
            <Home size={15} /> Go to Dashboard
          </a>
        </div>
      </div>
    );
  }
}
