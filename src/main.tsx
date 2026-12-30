import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Clean up any stale Vite dev service worker previously cached by the browser
if (import.meta.env.DEV && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((registrations) => {
      for (const reg of registrations) {
        const scriptUrl = reg.active?.scriptURL || reg.waiting?.scriptURL || reg.installing?.scriptURL || '';
        if (scriptUrl.includes('dev-sw.js')) {
          reg.unregister().catch(() => {});
        }
      }
    })
    .catch(() => {});
}

interface ErrorBoundaryState {
  error: Error | null;
}

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-[#F6F8FA] flex items-center justify-center p-6 text-[#0F1B2D]">
          <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h1 className="text-lg font-bold">अ‍ॅप लोड करताना अडचण आली</h1>
            <p className="text-sm text-[#526071]">
              कृपया पेज रिफ्रेश करा किंवा खालील बटनावर क्लिक करून पुन्हा सुरू करा.
            </p>
            <p className="text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-red-700 break-words">
              {this.state.error.message}
            </p>
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.removeItem('indosoft_laundry_session_v1');
                } catch {
                  // ignore
                }
                window.location.reload();
              }}
              className="w-full rounded-xl bg-[#0B5D6B] hover:bg-[#084752] text-white font-semibold py-2.5 text-sm cursor-pointer"
            >
              पुन्हा सुरू करा (Reload)
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  );
}
