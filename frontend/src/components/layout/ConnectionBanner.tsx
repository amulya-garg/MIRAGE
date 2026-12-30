import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ConnectionBannerProps {
  message: string;
  onRetry: () => void;
}

export function ConnectionBanner({ message, onRetry }: ConnectionBannerProps) {
  return (
    <div className="mx-auto max-w-[1600px] px-4 pt-4 lg:px-6">
      <div className="flex flex-col gap-3 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-100 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          <div>
            <p className="font-semibold text-rose-200">Backend connection unavailable</p>
            <p className="mt-0.5 text-xs text-rose-200/80">
              {message} Start the FastAPI server with{' '}
              <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-[11px] text-rose-100">
                uvicorn app.main:app --reload --port 8000
              </code>
              . Live events are never fabricated offline.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-rose-400/40 bg-rose-500/20 px-3 py-1.5 text-xs font-semibold text-rose-100 transition hover:bg-rose-500/30"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      </div>
    </div>
  );
}
