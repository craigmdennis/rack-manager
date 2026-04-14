import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App crashed:', error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ error: null });
  };

  handleClearData = () => {
    if (!confirm('Clear all local data and reload? This will wipe your localStorage copy.')) return;
    localStorage.removeItem('rack-manager-data');
    location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="flex h-dvh items-center justify-center bg-bg-primary p-8">
        <div className="max-w-lg w-full rounded-lg border border-border-subtle bg-bg-secondary p-6 space-y-4">
          <h1 className="text-xl font-semibold text-text-primary">Something went wrong</h1>
          <p className="text-sm text-text-secondary">
            The app hit an unexpected error and couldn't continue. Your data is still saved — try reloading first.
          </p>
          <pre className="text-xs font-mono bg-bg-primary border border-border-subtle rounded p-3 overflow-auto max-h-48 text-text-secondary">
            {this.state.error.message}
          </pre>
          <div className="flex gap-2">
            <button
              onClick={this.handleReset}
              className="px-3 py-1.5 text-sm rounded bg-accent-primary text-white hover:opacity-90"
            >
              Try again
            </button>
            <button
              onClick={() => location.reload()}
              className="px-3 py-1.5 text-sm rounded border border-border-subtle text-text-primary hover:bg-bg-primary"
            >
              Reload
            </button>
            <button
              onClick={this.handleClearData}
              className="px-3 py-1.5 text-sm rounded border border-border-subtle text-text-secondary hover:bg-bg-primary ml-auto"
            >
              Clear local data
            </button>
          </div>
        </div>
      </div>
    );
  }
}
