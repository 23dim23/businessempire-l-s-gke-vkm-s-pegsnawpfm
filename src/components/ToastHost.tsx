import React from 'react';
import { ToastMessage } from '../types/game';

interface ToastHostProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastHost: React.FC<ToastHostProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[60] flex flex-col gap-2 w-[calc(100%-24px)] max-w-sm pointer-events-none">
      {toasts.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onDismiss(t.id)}
          className={`pointer-events-auto text-left rounded-xl px-3.5 py-2.5 border shadow-xl backdrop-blur-md animate-toast-in cursor-pointer ${
            t.kind === 'success'
              ? 'bg-[#10231C]/95 border-emerald-500/45 text-emerald-100'
              : t.kind === 'error'
                ? 'bg-[#26141A]/95 border-rose-500/45 text-rose-100'
                : t.kind === 'warning'
                  ? 'bg-[#241E12]/95 border-[#F5B942]/50 text-amber-100'
                  : 'bg-[#141923]/95 border-[#00D2FF]/45 text-slate-100'
          }`}
        >
          <div className="text-xs font-bold leading-snug">{t.title}</div>
          {t.body && <div className="text-[11px] opacity-80 mt-0.5 leading-snug">{t.body}</div>}
        </button>
      ))}
    </div>
  );
};
