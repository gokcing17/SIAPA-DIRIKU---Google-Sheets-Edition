import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Terjadi gangguan tak terduga pada aplikasi.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = this.state.message;
      if (
        this.state.message.includes('Missing or insufficient permissions') ||
        this.state.message.includes('Apps Script')
      ) {
        friendlyMessage =
          'Koneksi ke database Google Sheets sekolah mengalami kendala. Silakan muat ulang atau periksa URL Web App Google Apps Script.';
      }

      return (
        <div className="min-h-screen bg-[#F0F6FA] flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-2xl border border-[#D5E3EC] bg-white p-8 shadow-sm text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#FDECE6] border border-[#F6C8B6] text-[#9A3412]">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-bold text-[#14532D]">
              Terjadi Kendala Koneksi atau Tampilan
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {friendlyMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#C85A32] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#A94825] transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
              Muat Ulang Aplikasi
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
