import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@tanstack/react-query', () => ({
  useSuspenseQuery: () => ({
    data: {
      articles: [
        { id: 'a1', name: 'Парфюм 1', sku: 'PRF-001', stock: 25, category_id: 'c1', created_by: 'Демо', created_at: '2026-10-14T11:04', edited_by: '', edited_at: null },
      ],
      categories: [{ id: 'c1', name: 'Некатегоризирани', parent_id: null }],
    },
  }),
}));
vi.mock('@/lib/erp-query', () => ({ erpListsQuery: {} }));
vi.mock('@/components/workspace-shell', () => ({ WorkspaceShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));

import { Articles, resetSessionAddedArticles } from '@/routes/_workspace/articles';

describe('Adding an article via dialog', () => {
  beforeEach(() => {
    resetSessionAddedArticles();
  });

  it('searches saved manufacturers, selects with the keyboard and accepts a new manufacturer', () => {
    render(<Articles />);
    fireEvent.click(screen.getByRole('button', { name: 'Добави артикул' }));
    fireEvent.change(screen.getByLabelText(/^Име/), { target: { value: 'Тестов артикул' } });
    fireEvent.change(screen.getByLabelText(/^SKU/), { target: { value: 'TEST-MAKER' } });
    fireEvent.change(screen.getByLabelText(/^Категория/), { target: { value: 'Некатегоризирани' } });
    fireEvent.click(screen.getByRole('button', { name: 'Информация за етикет' }));
    const input = screen.getByRole('combobox', { name: 'Производител' });
    fireEvent.change(input, { target: { value: 'Тестов производител' } });
    expect(screen.getByText('Няма съвпадение — ще се запише въведеният производител.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Запази' }));
    fireEvent.click(screen.getByRole('button', { name: 'Добави артикул' }));
    fireEvent.click(screen.getByRole('button', { name: 'Информация за етикет' }));
    const nextInput = screen.getByRole('combobox', { name: 'Производител' });
    fireEvent.click(screen.getByRole('button', { name: 'Отвори списъка с производители' }));
    expect(screen.getByRole('option', { name: 'Тестов производител' })).toBeInTheDocument();
    fireEvent.change(nextInput, { target: { value: 'Тестов' } });
    fireEvent.keyDown(nextInput, { key: 'ArrowDown' });
    fireEvent.keyDown(nextInput, { key: 'Enter' });
    expect(nextInput).toHaveValue('Тестов производител');
    expect(nextInput).toHaveAttribute('aria-expanded', 'false');
    fireEvent.focus(nextInput);
    fireEvent.keyDown(nextInput, { key: 'Escape' });
    expect(nextInput).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens the dialog, validates required fields and duplicate SKU, and adds the new article to the list', () => {
    render(<Articles />);

    fireEvent.click(screen.getByRole('button', { name: 'Добави артикул' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Запази' }));
    expect(screen.getByText('Въведете име на артикула.')).toBeInTheDocument();
    expect(screen.getByText('Въведете SKU на артикула.')).toBeInTheDocument();
    expect(screen.getByText('Изберете категория.')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/^Име/), { target: { value: 'Нов парфюм' } });
    const brandInput = screen.getByRole('combobox', { name: 'Марка' });
    fireEvent.focus(brandInput);
    fireEvent.change(brandInput, { target: { value: 'Lat' } });
    fireEvent.click(screen.getByRole('option', { name: 'Lattafa' }));
    expect(brandInput).toHaveValue('Lattafa');
    fireEvent.change(screen.getByLabelText(/^SKU/), { target: { value: 'prf-001' } });
    fireEvent.change(screen.getByLabelText(/^Баркод/), { target: { value: '3800123456789' } });
    fireEvent.change(screen.getByLabelText(/^Минимално количество/), { target: { value: '-5' } });
    fireEvent.change(screen.getByLabelText(/^Категория/), { target: { value: 'Нови продукти 06.11' } });
    fireEvent.click(screen.getByRole('button', { name: 'Запази' }));
    expect(screen.getByText('Артикул с този SKU вече съществува.')).toBeInTheDocument();
    expect(screen.getByText('Въведете цяло число, по-голямо или равно на 0.')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/^SKU/), { target: { value: 'PRF-999' } });
    fireEvent.change(screen.getByLabelText(/^Минимално количество/), { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Информация за етикет' }));
    fireEvent.change(screen.getByLabelText('Производител'), { target: { value: 'Lattafa Perfumes' } });
    fireEvent.change(screen.getByLabelText('Страна на произход'), { target: { value: 'ОАЕ' } });
    fireEvent.change(screen.getByLabelText('Обем / Нетно количество'), { target: { value: '100 ml' } });
    fireEvent.click(screen.getByRole('button', { name: 'Запази' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('PRF-999')).toBeInTheDocument();
    expect(screen.getByText('Нов парфюм')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Нов парфюм');

    fireEvent.click(screen.getByRole('button', { name: 'Преглед PRF-999' }));
    expect(screen.getByText('Lattafa')).toBeInTheDocument();
    expect(screen.getByText('3800123456789')).toBeInTheDocument();
    expect(screen.getByText('12 бр.')).toBeInTheDocument();
    expect(screen.getByText('Lattafa Perfumes')).toBeInTheDocument();
    expect(screen.getByText('100 ml')).toBeInTheDocument();
  });
});