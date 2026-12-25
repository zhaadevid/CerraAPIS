import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kesalahan pada tampilan aplikasi.',
    };
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo) {
    // Error is already captured in state for user-friendly recovery UI.
  }

  handleReload = () => {
    window.location.reload();
  };

  handleResetLocal = () => {
    try {
      window.localStorage.removeItem('cerra_api_state_v1');
    } catch {
      // Ignore storage failures
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F7FF] px-4 py-10 text-[#0D1F18]">
        <div className="w-full max-w-md rounded-3xl border border-[#E2E4EC] bg-white p-7 text-center shadow-[0_18px_40px_-14px_rgba(6,71,52,0.18)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-lg font-semibold tracking-tight text-[#0D1F18]">
            Halaman mengalami kendala
          </h1>
          <p className="mt-2 break-words text-xs leading-relaxed text-[#52605A]">
            {this.state.message}
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-[#064734] px-4 text-xs font-semibold text-[#F7F7FF] transition-colors hover:bg-[#043627]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Muat Ulang</span>
            </button>
            <button
              type="button"
              onClick={this.handleResetLocal}
              className="inline-flex h-10 flex-1 items-center justify-center rounded-full border border-[#E2E4EC] bg-white px-4 text-xs font-medium text-[#0D1F18] transition-colors hover:border-[#064734]/40 hover:text-[#064734]"
            >
              Reset Cache Lokal
            </button>
          </div>
        </div>
      </div>
    );
  }
}
