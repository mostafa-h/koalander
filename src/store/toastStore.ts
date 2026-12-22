import { create } from 'zustand';

export interface Toast {
  id: number;
  message: string;
  action?: { label: string; run: () => void };
}

interface ToastState {
  toast: Toast | null;
  show: (message: string, action?: Toast['action']) => void;
  dismiss: () => void;
}

let nextId = 0;

export const useToastStore = create<ToastState>((set) => ({
  toast: null,
  show: (message, action) => set({ toast: { id: ++nextId, message, action } }),
  dismiss: () => set({ toast: null }),
}));
