import { create } from 'zustand';

export type ToastState = 'idle' | 'posting' | 'success' | 'error';

interface ToastStore {
  state: ToastState;
  message: string;
  showPosting: (msg?: string) => void;
  showSuccess: (msg?: string) => void;
  showError: (msg?: string) => void;
  dismiss: () => void;
}

let dismissTimer: ReturnType<typeof setTimeout> | null = null;

export const useToastStore = create<ToastStore>((set) => ({
  state: 'idle',
  message: '',

  showPosting: (msg = 'Paylaşılıyor...') => {
    if (dismissTimer) clearTimeout(dismissTimer);
    set({ state: 'posting', message: msg });
  },

  showSuccess: (msg = 'Paylaşıldı!') => {
    if (dismissTimer) clearTimeout(dismissTimer);
    set({ state: 'success', message: msg });
    dismissTimer = setTimeout(() => set({ state: 'idle', message: '' }), 2500);
  },

  showError: (msg = 'Bir hata oluştu.') => {
    if (dismissTimer) clearTimeout(dismissTimer);
    set({ state: 'error', message: msg });
    dismissTimer = setTimeout(() => set({ state: 'idle', message: '' }), 3500);
  },

  dismiss: () => {
    if (dismissTimer) clearTimeout(dismissTimer);
    set({ state: 'idle', message: '' });
  },
}));
