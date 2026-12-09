import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getDemoErpLists } from '@/lib/demo-erp';
vi.mock('@tanstack/react-query', () => ({ useSuspenseQuery: () => ({ data: getDemoErpLists() }) }));
vi.mock('@/lib/erp-query', () => ({ erpListsQuery: {} }));
vi.mock('@/components/workspace-shell', () => ({ WorkspaceShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock('@tanstack/react-router', async importOriginal => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>();
  return { ...actual, useNavigate: () => vi.fn(), Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span> };
});
import { Route } from '@/routes/_workspace/orders';
const Orders = Route.options.component as React.ComponentType;
describe('Печатът на етикет работи след избор на поръчка', () => {
 it('Администраторът не може да отвори печат на етикет без избрана поръчка', () => {
  render(<Orders />);
  expect(screen.getByRole('button', { name: 'Печат на етикет' })).toBeDisabled();
 });
 it('Администраторът отваря етикетите след избор на поръчка и губи възможността след изчистване', () => {
  render(<Orders />);
  const choices = screen.getAllByRole('checkbox', { name: /^Избери поръчка / });
  fireEvent.click(choices[0]!);
  expect(screen.getByRole('button', { name: 'Печат на етикет' })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: 'Печат на етикет' }));
  expect(screen.getByRole('dialog')).toHaveTextContent('Продуктови етикети');
  fireEvent.click(screen.getByRole('button', { name: 'Затвори етикетите' }));
  fireEvent.click(screen.getByRole('button', { name: 'Изчисти избора' }));
  expect(screen.getByRole('button', { name: 'Печат на етикет' })).toBeDisabled();
 });
});
