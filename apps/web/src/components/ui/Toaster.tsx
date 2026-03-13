'use client';

import { useToastStore } from '../../store/slices/toast.store';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils/cn';

export function Toaster() {
  const { state, message } = useToastStore();

  const visible = state !== 'idle';

  return (
    <>
      {/* Top progress bar */}
      <div
        className={cn(
          'fixed top-0 left-0 right-0 z-[100] h-[3px] pointer-events-none transition-opacity duration-300',
          state === 'posting' ? 'opacity-100' : 'opacity-0',
        )}
      >
        <div className="h-full bg-primary progress-bar-indeterminate" />
      </div>

      {/* Floating toast card — bottom right, non-blocking */}
      <div
        className={cn(
          'fixed bottom-6 right-6 z-[100] pointer-events-none',
          'transition-all duration-300 ease-out',
          visible
            ? 'translate-y-0 opacity-100 scale-100'
            : 'translate-y-3 opacity-0 scale-95',
        )}
      >
        <div className={cn(
          'flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border text-sm font-medium',
          'bg-card backdrop-blur-sm min-w-[180px]',
          state === 'success' && 'border-green-500/30 bg-green-500/5 text-green-700 dark:text-green-400',
          state === 'error' && 'border-red-500/30 bg-red-500/5 text-red-600 dark:text-red-400',
          state === 'posting' && 'border-primary/20 text-foreground',
        )}>
          {state === 'posting' && (
            <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
          )}
          {state === 'success' && (
            <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
          )}
          {state === 'error' && (
            <XCircle className="w-4 h-4 text-red-500 shrink-0" />
          )}
          <span>{message}</span>
        </div>
      </div>
    </>
  );
}
