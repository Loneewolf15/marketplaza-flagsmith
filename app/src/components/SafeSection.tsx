import React from 'react';
import { api } from '../services/apiClient';

interface Props {
  /** Short name for the crash report, e.g. "TopEarners". */
  name: string;
  /** What to show instead of the broken part. Defaults to nothing (the rest of the page keeps working). */
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

interface State { failed: boolean }

/**
 * Keeps one broken part of the screen from taking down the whole app. The error is still sent to the
 * crash reporter so it can be fixed, but the user only loses that part, not the page.
 */
export class SafeSection extends React.Component<Props, State> {
  declare readonly props: Readonly<Props>;
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    try {
      api.telemetry?.reportCrash?.({
        error_message: `[${this.props.name}] ${error?.message || String(error)}`,
        stack_trace: `${error?.stack || ''}\n${info?.componentStack || ''}`.slice(0, 8000),
        app_version: '2.0.0',
        device_info: typeof navigator !== 'undefined' ? navigator.userAgent : 'browser',
      })?.catch?.(() => {});
    } catch { /* never throw from the boundary */ }
  }

  render() {
    if (this.state.failed) return this.props.fallback ?? null;
    return this.props.children;
  }
}

/** Full-screen fallback for the app root: one tap reloads. */
export const AppCrashFallback: React.FC = () => (
  <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: '#0b0b0f', color: '#f5f5f5', fontFamily: 'system-ui, sans-serif', textAlign: 'center' }}>
    <div>
      <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>Something went wrong</div>
      <div style={{ fontSize: 13, color: '#a3a3a3', marginBottom: 20 }}>We have been notified. Reload to continue shopping.</div>
      <button onClick={() => window.location.reload()} style={{ background: '#FF6B00', color: '#fff', border: 0, borderRadius: 12, padding: '12px 22px', fontWeight: 700, cursor: 'pointer' }}>
        Reload
      </button>
    </div>
  </div>
);
