"use client";

import { Component, type ReactNode } from "react";

type Props = { children: ReactNode; label?: string };
type State = { error: boolean };

export class WidgetErrorBoundary extends Component<Props, State> {
  state: State = { error: false };

  static getDerivedStateFromError(): State {
    return { error: true };
  }

  componentDidCatch(err: Error) {
    console.error(`[WidgetErrorBoundary:${this.props.label}]`, err);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="mx-auto w-full max-w-6xl px-4 py-6">
          <div className="gov-section border border-border p-6 text-center text-sm text-muted-foreground">
            <p className="font-semibold text-foreground">This section encountered an error.</p>
            <p className="mt-1">Please refresh the page. If the issue persists, visit your nearest Common Service Centre (CSC) for help.</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
