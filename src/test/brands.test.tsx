import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/components/workspace-shell', () => ({ WorkspaceShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));

import { Brands } from '@/routes/_workspace/brands';
import { resetBrands } from '@/lib/brands-store';

describe('Brands nomenclature', () => {
  beforeEach(() => {
    resetBrands();
  });

  it('validates empty and duplicate names, adds a new brand, and shows it in details', () => {
    render(<Brands />);

    fireEvent.click(screen.getByRole('button', { name: 'Добави марка' }));
    fireEvent.click(screen.getByRole('button', { name: 'Запази' }));
    expect(screen.getByText('Въведете име на марката.')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/^Име на марката/), { target: { value: 'lattafa' } });
    fireEvent.click(screen.getByRole('button', { name: 'Запази' }));
    expect(screen.getByText('Марка с това име вече съществува.')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/^Име на марката/), { target: { value: 'Swiss Arabian' } });
    fireEvent.change(screen.getByLabelText('Дистрибутор'), { target: { value: 'Тестов дистрибутор' } });
    fireEvent.change(screen.getByLabelText('Адрес на дистрибутора'), { target: { value: 'София, ул. Примерна 12' } });
    fireEvent.change(screen.getByLabelText('Държава / Произход'), { target: { value: 'ОАЕ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Запази' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Swiss Arabian')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Swiss Arabian');

    fireEvent.click(screen.getByRole('button', { name: 'Преглед Swiss Arabian' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Swiss Arabian');
    expect(screen.getByRole('dialog')).toHaveTextContent('Тестов дистрибутор');
    expect(screen.getByRole('dialog')).toHaveTextContent('София, ул. Примерна 12');
    fireEvent.click(screen.getByRole('button', { name: 'Редактирай' }));
    expect(screen.getByLabelText('Дистрибутор')).toHaveValue('Тестов дистрибутор');
    expect(screen.getByLabelText('Адрес на дистрибутора')).toHaveValue('София, ул. Примерна 12');
    fireEvent.change(screen.getByLabelText('Адрес на дистрибутора'), { target: { value: 'Пловдив, ул. Примерна 3' } });
    fireEvent.change(screen.getByLabelText('Дистрибутор'), { target: { value: 'Нов дистрибутор' } });
    fireEvent.click(screen.getByRole('button', { name: 'Запази' }));
    fireEvent.click(screen.getByRole('button', { name: 'Преглед Swiss Arabian' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Нов дистрибутор');
    expect(screen.getByRole('dialog')).toHaveTextContent('Пловдив, ул. Примерна 3');
  });
});