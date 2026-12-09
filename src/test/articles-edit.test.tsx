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

describe('Editing an article', () => {
  beforeEach(() => resetSessionAddedArticles());

  it('edits an existing article from its details without duplicating it or changing stock', () => {
    render(<Articles />);
    fireEvent.click(screen.getByRole('button', { name: 'Преглед PRF-001' }));
    fireEvent.click(screen.getByRole('button', { name: 'Редактирай' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Редактирай артикул');
    expect(screen.getByLabelText(/^Име/)).toHaveValue('Парфюм 1');
    expect(screen.getByLabelText(/^SKU/)).toHaveValue('PRF-001');
    fireEvent.change(screen.getByLabelText(/^Име/), { target: { value: 'Обновен парфюм' } });
    fireEvent.change(screen.getByLabelText('Баркод'), { target: { value: '3801234567890' } });
    fireEvent.click(screen.getByRole('button', { name: 'Информация за етикет' }));
    fireEvent.change(screen.getByLabelText('Производител'), { target: { value: 'Тестов производител' } });
    fireEvent.click(screen.getByRole('button', { name: 'Запази' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getAllByText('PRF-001')).toHaveLength(1);
    expect(screen.getByText('25 бр.')).toBeInTheDocument();
    expect(screen.queryByText('Парфюм 1')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('редактиран');
    fireEvent.click(screen.getByRole('button', { name: 'Преглед PRF-001' }));
    expect(screen.getByText('3801234567890')).toBeInTheDocument();
    expect(screen.getByText('Тестов производител')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Редактирай' }));
    expect(screen.getByLabelText(/^Име/)).toHaveValue('Обновен парфюм');
    fireEvent.change(screen.getByLabelText(/^Име/), { target: { value: 'Незаписана промяна' } });
    fireEvent.click(screen.getByRole('button', { name: 'Отказ' }));
    expect(screen.getByRole('button', { name: 'Обновен парфюм' })).toBeInTheDocument();
    expect(screen.queryByText('Незаписана промяна')).not.toBeInTheDocument();
  });
});
