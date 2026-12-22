import { create } from 'zustand';

/** Goes up after every write, which tells open screens to read again. */
export const useDataRevision = create<{ revision: number; changed: () => void }>((set) => ({
  revision: 0,
  changed: () => set((s) => ({ revision: s.revision + 1 })),
}));
