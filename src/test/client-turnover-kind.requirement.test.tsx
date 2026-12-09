import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { ClientTurnoverReport } from '@/components/client-turnover-report';

vi.mock('@/components/workspace-shell', () => ({
  WorkspaceShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const open = () => render(<ClientTurnoverReport today={new Date(2026, 11, 9)} />);
const table = () => within(screen.getByRole('table'));

describe('Оборотът по клиенти се отваря с юридически лица и позволява избор на физически лица', () => {
  it('Потребителят вижда само юридически лица при отваряне на справката', () => {
    open();
    expect(screen.getByLabelText('Вид клиент')).toHaveValue('company');
    expect(table().getByText('Козметик Груп ООД')).toBeInTheDocument();
    expect(table().getByText('Перлана ООД')).toBeInTheDocument();
    expect(table().queryByText('Мария Георгиева')).not.toBeInTheDocument();
    expect(table().queryByText('Иван Иванов')).not.toBeInTheDocument();
  });

  it('Потребителят избира физически лица и вижда само техния оборот', () => {
    open();
    fireEvent.change(screen.getByLabelText('Вид клиент'), { target: { value: 'person' } });
    expect(table().getByText('Мария Георгиева')).toBeInTheDocument();
    expect(table().getByText('Иван Иванов')).toBeInTheDocument();
    expect(table().queryByText('Козметик Груп ООД')).not.toBeInTheDocument();
    expect(table().queryByText('Перлана ООД')).not.toBeInTheDocument();
  });
});
