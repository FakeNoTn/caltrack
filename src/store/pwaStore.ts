import { create } from 'zustand';

interface PwaState {
  deferredPrompt: any;
  setDeferredPrompt: (prompt: any) => void;
  clearPrompt: () => void;
}

export const usePwaStore = create<PwaState>((set) => ({
  deferredPrompt: null,
  setDeferredPrompt: (prompt) => set({ deferredPrompt: prompt }),
  clearPrompt: () => set({ deferredPrompt: null }),
}));
