import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet, RouterProvider } from '@tanstack/react-router';
import { LowStockBell } from '@/components/low-stock-bell';
import { resetOrderNotices } from '@/lib/order-notices';
import { createOrder } from '@/lib/orders-store';
import { resetLowStock } from '@/lib/low-stock';

async function openBell() {
  const root = createRootRoute({ component: Outlet });
  const home = createRoute({ getParentRoute: () => root, path: '/', component: LowStockBell });
  const detail = createRoute({ getParentRoute: () => root, path: '/orders/$id', component: () => <h1>Детайли на поръчката</h1> });
  const router = createRouter({ routeTree: root.addChildren([home, detail]), history: createMemoryHistory({ initialEntries: ['/'] }) });
  await router.load();
  render(<RouterProvider router={router} />);
  fireEvent.click(await screen.findByRole('button', { name: /^Известия/ }));
  return router;
}

describe('Order notifications', () => {
  beforeEach(() => { resetOrderNotices(); resetLowStock(); });

  it('shows an unprinted order and opens its details', async () => {
    const router = await openBell();
    const notice = screen.getByRole('group', { name: 'Неразпечатана поръчка ORD-0024' });
    expect(notice).toHaveTextContent('Мария Иванова');
    fireEvent.click(within(notice).getByRole('link'));
    expect(await screen.findByRole('heading', { name: 'Детайли на поръчката' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/orders/ORD-0024');
  });

  it('keeps a read order visible until printing is explicitly confirmed', async () => {
    await openBell();
    const notice = screen.getByRole('group', { name: 'Неразпечатана поръчка ORD-0024' });
    fireEvent.click(within(notice).getByRole('button', { name: 'Прочетено' }));
    expect(notice).toBeInTheDocument();
    fireEvent.click(within(notice).getByRole('button', { name: 'Потвърди: Разпечатана' }));
    expect(screen.queryByRole('group', { name: 'Неразпечатана поръчка ORD-0024' })).not.toBeInTheDocument();
  });

  it('shows a notification when a new demonstration order is created', async () => {
    await openBell();
    let id = '';
    act(() => {
      id = createOrder({ customer: 'Примерен клиент', phone: '0888111222', city: 'Ямбол', address: 'Примерен адрес', courier: 'Еконт', items: [], shipping: 0, note: '', payment: 'Наложен платеж' }).id;
    });
    expect(screen.getByRole('group', { name: `Неразпечатана поръчка ${id}` })).toHaveTextContent('Примерен клиент');
  });

  it('marks both stock and order notifications as read without confirming printing', async () => {
    await openBell();
    fireEvent.click(screen.getByRole('button', { name: 'Маркирай всички' }));
    expect(screen.getByRole('button', { name: 'Известия' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Неразпечатана поръчка ORD-0024' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Прочетено' })).not.toBeInTheDocument();
    expect(screen.getAllByText('Изчерпана свободна наличност')).toHaveLength(2);
  });
});