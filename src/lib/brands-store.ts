import { useSyncExternalStore } from 'react';

export type Brand = {
  id: number;
  name: string;
  origin: string;
  distributor: string;
  distributorAddress: string;
  createdAt: string;
  createdBy: string;
};

const INITIAL_BRANDS: Brand[] = [
  { id: 1, name: 'Lattafa', origin: 'ОАЕ', distributor: '', distributorAddress: '', createdAt: '14.10.2026, 09:00', createdBy: 'Венелин Тодоров' },
  { id: 2, name: 'Afnan', origin: 'ОАЕ', distributor: '', distributorAddress: '', createdAt: '14.10.2026, 09:05', createdBy: 'Венелин Тодоров' },
  { id: 3, name: 'Armaf', origin: 'ОАЕ', distributor: '', distributorAddress: '', createdAt: '14.10.2026, 09:10', createdBy: 'Венелин Тодоров' },
  { id: 4, name: 'Al Haramain', origin: 'ОАЕ', distributor: '', distributorAddress: '', createdAt: '14.10.2026, 09:15', createdBy: 'Венелин Тодоров' },
  { id: 5, name: 'Maison Alhambra', origin: 'ОАЕ', distributor: '', distributorAddress: '', createdAt: '14.10.2026, 09:20', createdBy: 'Венелин Тодоров' },
  { id: 6, name: 'Rasasi', origin: 'ОАЕ', distributor: '', distributorAddress: '', createdAt: '14.10.2026, 09:25', createdBy: 'Венелин Тодоров' },
];

let brands: Brand[] = [...INITIAL_BRANDS];
const listeners = new Set<() => void>();
const emit = () => { listeners.forEach(fn => fn()); };

const nowLabel = () => new Date().toLocaleString('bg-BG', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export function useBrands(): Brand[] {
  return useSyncExternalStore(
    fn => { listeners.add(fn); return () => { listeners.delete(fn); }; },
    () => brands,
    () => INITIAL_BRANDS,
  );
}

export function addBrand(input: { name: string; origin: string; distributor?: string; distributorAddress?: string }): Brand {
  const next: Brand = {
    id: Math.max(0, ...brands.map(b => b.id)) + 1,
    name: input.name.trim(),
    origin: input.origin.trim(),
    distributor: input.distributor?.trim() ?? '',
    distributorAddress: input.distributorAddress?.trim() ?? '',
    createdAt: nowLabel(),
    createdBy: 'Венелин Тодоров',
  };
  brands = [next, ...brands];
  emit();
  return next;
}

export function updateBrand(id: number, input: { name: string; origin: string; distributor?: string; distributorAddress?: string }): void {
  brands = brands.map(b => b.id === id ? { ...b, name: input.name.trim(), origin: input.origin.trim(), distributor: input.distributor?.trim() ?? b.distributor, distributorAddress: input.distributorAddress?.trim() ?? b.distributorAddress } : b);
  emit();
}

export function deleteBrand(id: number): void {
  brands = brands.filter(b => b.id !== id);
  emit();
}

export function resetBrands(): void {
  brands = [...INITIAL_BRANDS];
  emit();
}