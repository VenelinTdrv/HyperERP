import { useSyncExternalStore } from 'react';

// Public preview acknowledgements only; never an operational print audit.
type NoticeState = { read: readonly string[]; printed: readonly string[] };
let state: NoticeState = { read: [], printed: [] };
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const snapshot = () => state;
export const useOrderNotices = () => useSyncExternalStore(subscribe, snapshot, snapshot);
const emit = () => listeners.forEach(listener => listener());

export function readOrderNotices(ids: string[]) {
  state = { ...state, read: [...new Set([...state.read, ...ids])] };
  emit();
}

export function confirmOrderPrinted(id: string) {
  state = { read: [...new Set([...state.read, id])], printed: [...new Set([...state.printed, id])] };
  emit();
}

export function resetOrderNotices() {
  state = { read: [], printed: [] };
  emit();
}