import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDemoErpLists } from '@/lib/demo-erp';
import { resetPayments, setPayments, type Payment } from '@/lib/payments-store';

vi.mock('@/components/workspace-shell', () => ({ WorkspaceShell: ({ children }: { children: ReactNode }) => <div>{children}</div> }));
vi.mock('@tanstack/react-router', async importOriginal => {
 const original = await importOriginal<typeof import('@tanstack/react-router')>();
 return { ...original, useNavigate: () => vi.fn(), Link: ({ children }: { children: ReactNode }) => <span>{children}</span> };
});
import { Route } from '@/routes/_workspace/index';

const payment = (id: string, amount: string, status: string, createdBy?: string): Payment => ({
 id, orderId: 'ORD-0024', saleId: 'SAL-0024', client: 'Примерен клиент', agent: 'Примерен продавач',
 amount, status, method: 'Банков път', source: 'Pigeon', date: '2026-12-11', reference: '', note: '',
 phone: '', settlement: '', warehouse: '', paid: '', ...(createdBy ? { createdBy } : {}),
});
const mount = () => {
 const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
 client.setQueryData(['demo', 'erp', 'lists'], getDemoErpLists());
 const Sales = Route.options.component as ComponentType;
 return render(<QueryClientProvider client={client}><Sales /></QueryClientProvider>);
};
const cell = () => {
 const row = screen.getByRole('button', { name: /^ORD-0024$/ }).closest('tr');
 if (!row) throw new Error('Missing sale row');
 return within(row).getAllByRole('cell')[6]!;
};

describe('Sales payment column', () => {
 beforeEach(() => resetPayments());
 it('shows received and partial amounts with their creators, excluding pending, refused and returned payments', () => {
  setPayments(() => [payment('p1', '20', 'Получено', 'Администратор А'), payment('p2', '5.5', 'Частично', 'Администратор Б'),
   payment('p3', '100', 'Очаквано'), payment('p4', '100', 'Отказано'), payment('p5', '100', 'Върнато')]);
  mount();
  expect(screen.getByRole('columnheader', { name: /^Плащане$/ })).toBeInTheDocument();
  expect(cell()).toHaveTextContent('25,50 €');
  expect(cell()).toHaveTextContent('Администратор А, Администратор Б');
 });
 it('shows zero and no author when the sale has no received payment', () => {
  setPayments(() => [payment('p1', '100', 'Очаквано')]);
  mount();
  expect(cell()).toHaveTextContent('0,00 €');
  expect(cell()).toHaveTextContent('—');
 });
 it('updates the visible sale after a payment changes and shows the summary in its details', () => {
  setPayments(() => [payment('p1', '20', 'Получено', 'Администратор А')]);
  mount();
  act(() => setPayments(rows => rows.map(row => ({ ...row, amount: '35' }))));
  expect(cell()).toHaveTextContent('35,00 €');
  fireEvent.click(screen.getByRole('button', { name: /^Преглед ORD-0024$/ }));
  expect(screen.getByRole('dialog')).toHaveTextContent('Постъпила сума35,00 €');
  expect(screen.getByRole('dialog')).toHaveTextContent('Добавил плащанетоАдминистратор А');
 });
 it('does not present a seller or editor as the creator of a legacy payment', () => {
  setPayments(() => [{ ...payment('p1', '20', 'Получено'), editedBy: 'Примерен редактор' }]);
  mount();
  expect(cell()).toHaveTextContent('20,00 €—');
  expect(cell()).not.toHaveTextContent('Примерен редактор');
  expect(cell()).not.toHaveTextContent('Примерен продавач');
 });
});