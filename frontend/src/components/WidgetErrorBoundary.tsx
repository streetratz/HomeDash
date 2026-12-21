/**
 * Contains a render error to a single widget tile so one bad widget cannot
 * take down the dashboard (#86). Resets automatically when `resetKey` changes,
 * e.g. after the widget's config is edited.
 */

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { isChunkLoadError } from './ChunkErrorBoundary.js';

interface Props {
  children: ReactNode;
  widgetLabel: string;
  resetKey: string;
}

interface State {
  error: Error | null;
  resetKey: string;
}

export class WidgetErrorBoundary extends Component<Props, State> {
  override state: State = { error: null, resetKey: this.props.resetKey };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    if (props.resetKey !== state.resetKey) {
      return { error: null, resetKey: props.resetKey };
    }
    return null;
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[Widget] ${this.props.widgetLabel} failed to render:`, error, info.componentStack);
  }

  handleRetry = () => {
    // React caches a failed lazy() import, so only a reload can fetch the
    // widget's chunk again (typically after HomeDash was updated).
    if (isChunkLoadError(this.state.error)) {
      window.location.reload();
      return;
    }
    this.setState({ error: null });
  };

  override render() {
    if (!this.state.error) return this.props.children;
    const staleChunk = isChunkLoadError(this.state.error);

    return (
      <div
        role="alert"
        className="flex h-full flex-col items-center justify-center gap-2 p-3 text-center text-sm"
      >
        <AlertTriangle className="h-5 w-5 text-status-warning" aria-hidden="true" />
        <p className="font-medium text-foreground">{this.props.widgetLabel} couldn&apos;t load</p>
        <p className="text-xs text-muted-foreground">
          {staleChunk
            ? 'HomeDash was updated. Reload to load this widget.'
            : "Check this widget's settings, then retry."}
        </p>
        <button
          type="button"
          onClick={this.handleRetry}
          className="mt-1 inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-[transform,background-color] duration-150 ease-out hover:bg-muted active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {staleChunk ? 'Reload' : 'Retry'}
        </button>
      </div>
    );
  }
}
