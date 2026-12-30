import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${
        fullScreen ? 'min-h-screen bg-surface' : 'py-16'
      }`}
    >
      <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
      {label && <p className="text-sm font-medium text-slate-500">{label}</p>}
    </div>
  );
}
