import React, { Component } from 'react';
import { Button } from '@/src/components/ui/button';

export interface ErrorBoundaryProps {
  children: React.ReactNode;
}

export interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      const errorMessage = this.state.error?.message || "Something went wrong.";

      return (
        <div className="flex flex-col items-center justify-center h-screen bg-neutral-50 p-4 text-center">
          <h2 className="text-2xl font-medium text-neutral-900 mb-4">Application Error</h2>
          <p className="text-neutral-600 mb-6 max-w-md">{errorMessage}</p>
          <Button onClick={() => window.location.reload()}>Reload Application</Button>
        </div>
      );
    }

    return this.props.children;
  }
}
