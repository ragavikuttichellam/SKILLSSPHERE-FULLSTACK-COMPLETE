import { Component } from 'react';

/**
 * Top-level render-error safety net. Without this, ANY uncaught error
 * thrown during rendering anywhere in the tree (a null pointer on data
 * that hasn't loaded yet, a malformed API response, a bad third-party
 * component) unmounts the entire app and leaves the user staring at a
 * blank white screen with no way to recover short of manually reloading.
 *
 * This must be a class component — React's error boundary API
 * (getDerivedStateFromError / componentDidCatch) has no hooks equivalent.
 */
export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // In a real deployment, forward this to an error-tracking service
    // (Sentry, Datadog, etc.) instead of just console.error.
    console.error('Uncaught render error:', error, info?.componentStack);
  }

  handleReload = () => {
    this.setState({ hasError: false });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0A0A0F] text-white flex flex-col items-center justify-center gap-4 px-6 text-center">
          <div className="text-6xl">⚠️</div>
          <h1 className="text-2xl font-bold">Something went wrong</h1>
          <p className="text-gray-400 max-w-md">
            An unexpected error occurred. Please try reloading the page — if
            the problem continues, contact support.
          </p>
          <button
            onClick={this.handleReload}
            className="bg-primary hover:bg-primary-dark text-white text-sm px-5 py-2.5 rounded-xl transition"
          >
            ← Back to home
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
