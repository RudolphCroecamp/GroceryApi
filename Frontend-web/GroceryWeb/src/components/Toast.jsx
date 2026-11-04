import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function Toast({ message, type = 'success', onClose, duration = 3000 }) {
  useEffect(() => {
    if (!message) return;

    // Auto-dismiss after duration (default 3 seconds)
    const timer = setTimeout(() => {
      onClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [message, duration, onClose]);

  if (!message) return null;

  const isSuccess = type === 'success';

  return (
    <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 bg-slate-900 text-white rounded-xl shadow-2xl border border-slate-700 animate-in slide-in-from-bottom-5 fade-in duration-200 max-w-md">
      {isSuccess ? (
        <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
      ) : (
        <AlertCircle className="w-5 h-5 text-amber-400 flex-shrink-0" />
      )}

      <span className="text-sm font-medium pr-2">{message}</span>

      <button
        onClick={onClose}
        className="text-slate-400 hover:text-white p-1 rounded-lg transition ml-auto"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}