import React from 'react';
import { AlertTriangle, RefreshCw, ExternalLink, LogOut } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth, FIREBASE_CONSOLE_DATA_URL } from '../firebase';
import { isQuotaExceededError } from '../services/firestoreError';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Ha ocurrido un error inesperado en la aplicación.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, info);
  }

  private parseErrorDetails(): { summary: string; path?: string; op?: string } {
    try {
      const parsed = JSON.parse(this.state.errorMessage);
      if (parsed && typeof parsed === 'object' && 'error' in parsed) {
        return {
          summary: String(parsed.error),
          path: parsed.path ? String(parsed.path) : undefined,
          op: parsed.operationType ? String(parsed.operationType) : undefined,
        };
      }
    } catch {
      // Not JSON
    }
    return { summary: this.state.errorMessage };
  }

  render() {
    if (this.state.hasError) {
      const quotaHit = isQuotaExceededError(this.state.errorMessage);
      const details = this.parseErrorDetails();

      return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl shadow-xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {quotaHit
                    ? 'Límite diario de Firestore alcanzado'
                    : 'Error de conexión o permisos con Firebase'}
                </h2>
                <p className="text-xs text-slate-500">
                  {quotaHit
                    ? 'La cuota gratuita diaria se restablecerá mañana o puede actualizar el plan del proyecto.'
                    : 'No se pudo completar la operación en la base de datos.'}
                </p>
              </div>
            </div>

            {quotaHit && (
              <a
                href={FIREBASE_CONSOLE_DATA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-500 underline"
              >
                Abrir consola de Firestore para revisar plan
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-[11px] font-mono text-slate-700 space-y-1 max-h-44 overflow-y-auto break-all">
              <div>{details.summary}</div>
              {details.op && details.path && (
                <div className="text-slate-500">
                  Operación: {details.op} · Ruta: {details.path}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                onClick={async () => {
                  try {
                    await signOut(auth);
                  } catch {
                    // ignore
                  }
                  this.setState({ hasError: false, errorMessage: '' });
                  window.location.reload();
                }}
                className="flex items-center gap-2 px-3.5 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Cerrar sesión
              </button>
              <button
                onClick={() => {
                  this.setState({ hasError: false, errorMessage: '' });
                  window.location.reload();
                }}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Reintentar
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
