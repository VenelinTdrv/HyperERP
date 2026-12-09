// Isolated demonstration data for the "Оборот по клиенти" report.
import { countsForTurnover, iso, orderTurnover, turnoverOrders, type TurnoverOrder, type TurnoverRow } from './staff-turnover';
import type { ClientKind } from './clients-store';

export type TurnoverClient = {
  id: number;
  name: string;
  kind: ClientKind;
  identifier: string;
};

export type ClientTurnoverOrder = TurnoverOrder & { clientId: number };
export type ClientTurnoverRow = TurnoverRow & { id: number; clientKind: ClientKind; identifier: string };

export const TURNOVER_CLIENTS: TurnoverClient[] = [
  { id: 11, name: 'Козметик Груп ООД', kind: 'company', identifier: 'ЕИК 205987654' },
  { id: 12, name: 'Бюти Трейд ЕООД', kind: 'company', identifier: 'ЕИК 206345781' },
  { id: 13, name: 'Арома Дистрибуция АД', kind: 'company', identifier: 'ЕИК 103456789' },
  { id: 14, name: 'Студио Лотос ЕООД', kind: 'company', identifier: 'ЕИК 204718293' },
  { id: 15, name: 'Перлана ООД', kind: 'company', identifier: 'ЕИК 201357924' },
  { id: 1, name: 'Мария Георгиева', kind: 'person', identifier: 'Физическо лице' },
  { id: 2, name: 'Иван Иванов', kind: 'person', identifier: 'Физическо лице' },
  { id: 3, name: 'Елена Петрова', kind: 'person', identifier: 'Физическо лице' },
  { id: 4, name: 'Георги Димитров', kind: 'person', identifier: 'Физическо лице' },
  { id: 5, name: 'Николина Стефанова', kind: 'person', identifier: 'Физическо лице' },
];

// Reuse the completed-order amounts and dates, while keeping client attribution isolated.
export function clientTurnoverOrders(today = new Date()): ClientTurnoverOrder[] {
  return turnoverOrders(today).map((order, index) => ({
    ...order,
    clientId: TURNOVER_CLIENTS[index % TURNOVER_CLIENTS.length]!.id,
  }));
}

export function clientTurnover(orders: ClientTurnoverOrder[], clientId: number, from: string, to: string) {
  return orders
    .filter(order => order.clientId === clientId && countsForTurnover(order) && (!from || order.date >= from) && (!to || order.date <= to))
    .reduce((sum, order) => sum + orderTurnover(order), 0);
}

export function clientTurnoverRows(orders: ClientTurnoverOrder[], today: Date, from: string, to: string): ClientTurnoverRow[] {
  const now = iso(today);
  const monthStart = iso(new Date(today.getFullYear(), today.getMonth(), 1));
  const yearStart = iso(new Date(today.getFullYear(), 0, 1));
  return TURNOVER_CLIENTS.map(client => ({
    id: client.id,
    name: client.name,
    kind: client.kind === 'company' ? 'Юридическо лице' : 'Физическо лице',
    clientKind: client.kind,
    identifier: client.identifier,
    month: clientTurnover(orders, client.id, monthStart, now),
    year: clientTurnover(orders, client.id, yearStart, now),
    period: clientTurnover(orders, client.id, from, to),
  }));
}
