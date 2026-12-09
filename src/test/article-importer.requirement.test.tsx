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

describe('Информацията за вносителя в етикета не се променя', () => {
  beforeEach(() => resetSessionAddedArticles());

  it('Администраторът вижда постоянните данни за вносителя и не може да ги променя', () => {
    render(<Articles />);
    fireEvent.click(screen.getByRole('button', { name: 'Добави артикул' }));
    fireEvent.click(screen.getByRole('button', { name: 'Информация за етикет' }));
    const importer = screen.getByLabelText('Вносител / Дистрибутор');
    expect(importer).toHaveValue('Георги Желев 2009 ЕАД');
    expect(importer).toHaveAttribute('readonly');
    const address = screen.getByLabelText('Адрес на вносителя');
    expect(address).toHaveValue('Ямбол, ул. Индустриална 1, тел. 0893 292 323');
    expect(address).toHaveAttribute('readonly');
    fireEvent.change(importer, { target: { value: 'Друг вносител' } });
    fireEvent.click(screen.getByRole('button', { name: 'Основни данни' }));
    fireEvent.change(screen.getByLabelText(/^Име/), { target: { value: 'Тестов артикул' } });
    fireEvent.change(screen.getByLabelText(/^SKU/), { target: { value: 'FIXED-IMPORTER' } });
    fireEvent.change(screen.getByLabelText(/^Категория/), { target: { value: 'Некатегоризирани' } });
    fireEvent.click(screen.getByRole('button', { name: 'Запази' }));
    fireEvent.click(screen.getByRole('button', { name: 'Преглед FIXED-IMPORTER' }));
    expect(screen.getByText('Георги Желев 2009 ЕАД', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('Ямбол, ул. Индустриална 1, тел. 0893 292 323', { exact: true })).toBeInTheDocument();
    expect(screen.queryByText('Друг вносител')).not.toBeInTheDocument();
  });
});
