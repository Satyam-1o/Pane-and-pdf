import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Alert, Button } from '../ui';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/** Keeps a render-time crash from blanking the whole app. */
export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled UI error', error, info);
  }

  override render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="mx-auto max-w-xl space-y-3 p-8">
        <Alert>
          <p className="font-medium">Something went wrong.</p>
          <p className="mt-1 break-words text-sm">{error.message}</p>
        </Alert>
        <Button variant="primary" onClick={() => window.location.reload()}>
          Reload the app
        </Button>
      </div>
    );
  }
}
