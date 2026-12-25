import { Component, type ReactNode } from 'react';
import { Button } from '@/src/components/ui/button';
import { classifyFailure, recoveryAdvice, type Failure } from '@/src/lib/appErrors';

export interface ErrorBoundaryProps {
  children: ReactNode;
  toolName?: string;
  /** Optional dialogs can close and report an error without replacing the current tool. */
  onDismissError?: (advice: string) => void;
}

export interface ErrorBoundaryState {
  failure: Failure | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failure: null };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { failure: classifyFailure(error) };
  }

  componentDidCatch() {
    const { failure } = this.state;
    if (failure) this.props.onDismissError?.(recoveryAdvice[failure]);
  }

  render() {
    const { children, toolName, onDismissError } = this.props;
    const { failure } = this.state;
    if (!failure) return children;
    if (onDismissError) return null;

    // React.lazy caches rejected imports. Remounting only helps with render failures.
    const canRetry = failure === 'unexpected' || failure === 'network';
    return (
      <div role="alert" className={`flex flex-col items-center justify-center gap-3 bg-background p-4 text-center ${toolName ? 'flex-1' : 'min-h-dvh'}`}>
        <h2 className="text-xl font-semibold text-foreground">{toolName ?? 'Case Assistant'} could not load</h2>
        <p className="max-w-md text-sm text-muted-foreground">{recoveryAdvice[failure]}</p>
        {toolName && <p className="text-sm text-muted-foreground">You can still choose another tool.</p>}
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {canRetry && <Button onClick={() => this.setState({ failure: null })}>Try again</Button>}
          <Button variant={canRetry ? 'outline' : 'default'} onClick={() => window.location.reload()}>Reload page</Button>
        </div>
      </div>
    );
  }
}
