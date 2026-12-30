import React from "react";

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || "Unexpected rendering error" };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg)] text-[var(--ink)]">
          <div className="lab-panel rounded-xl p-6 max-w-md w-full space-y-3 text-center">
            <div className="font-mono-tech text-xs font-bold text-[var(--orange)]">PRINTRIX RECOVERY</div>
            <h1 className="text-lg font-black">Something went wrong loading this view</h1>
            <p className="text-xs text-[var(--muted)]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded bg-[var(--orange)] text-white font-bold text-xs"
            >
              Reload PRINTRIX
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
