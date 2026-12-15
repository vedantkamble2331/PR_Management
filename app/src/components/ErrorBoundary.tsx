import { Component, type ErrorInfo, type ReactNode } from 'react'

/**
 * App-wide error boundary with a branded fallback, so an unexpected runtime error
 * shows a calm recovery screen instead of a blank page.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Hook for a real error-reporting service later.
    console.error('Unhandled error:', error, info)
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-6 text-center">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-1/3 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/20 blur-[100px]" />
        </div>
        <div className="relative">
          <p className="font-display text-5xl font-bold text-gradient">Oops</p>
          <h1 className="mt-4 font-display text-2xl font-bold">Something went wrong</h1>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            An unexpected error interrupted the app. Reloading usually fixes it.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground shadow-glow transition hover:brightness-110"
            >
              Reload
            </button>
            <a
              href="/"
              className="inline-flex h-11 items-center rounded-lg border border-border px-5 font-semibold text-foreground transition hover:bg-surface-2/60"
            >
              Back to home
            </a>
          </div>
        </div>
      </div>
    )
  }
}
