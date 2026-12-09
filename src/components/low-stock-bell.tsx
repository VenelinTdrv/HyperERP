import { useSyncExternalStore } from 'react';
import { Link } from '@tanstack/react-router';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { lowStockSnapshot, lowStockSubscribe, markNoticeRead, LOW_STOCK_WAREHOUSE } from '@/lib/low-stock';
import { useOrders } from '@/lib/orders-store';
import { confirmOrderPrinted, readOrderNotices, useOrderNotices } from '@/lib/order-notices';

export function LowStockBell() {
  const { notices } = useSyncExternalStore(lowStockSubscribe, lowStockSnapshot, lowStockSnapshot);
  const orders = useOrders();
  const orderNotices = useOrderNotices();
  const unprinted = orders.filter(order => order.status !== 'Анулирана' && !orderNotices.printed.includes(order.id));
  const unread = notices.filter(n => !n.read).length + unprinted.filter(order => !orderNotices.read.includes(order.id)).length;
  const markAll = () => { markNoticeRead(); readOrderNotices(unprinted.map(order => order.id)); };
  return <Popover><PopoverTrigger asChild><Button variant="ghost" size="icon" className="relative" aria-label={`Известия${unread ? ` (${unread} непрочетени)` : ''}`} title="Известия"><Bell size={17} />{unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[9px] font-bold text-destructive-foreground">{unread}</span>}</Button></PopoverTrigger>
    <PopoverContent align="end" className="w-80 p-0"><div className="flex items-center justify-between border-b border-border px-3 py-2"><strong className="text-sm">Известия</strong><Button variant="ghost" size="sm" disabled={!unread} onClick={markAll}>Маркирай всички</Button></div>
      <div className="max-h-80 overflow-y-auto">{unprinted.map(order => <div key={order.id} className={`border-b border-border px-3 py-2 text-xs ${orderNotices.read.includes(order.id) ? 'opacity-60' : ''}`} role="group" aria-label={`Неразпечатана поръчка ${order.id}`}>
        <div className="flex justify-between gap-2"><strong className="text-warning">Неразпечатана поръчка</strong>{!orderNotices.read.includes(order.id) && <button type="button" className="text-primary hover:underline" onClick={() => readOrderNotices([order.id])}>Прочетено</button>}</div>
        <Link to="/orders/$id" params={{ id: order.id }} className="font-semibold text-primary hover:underline" onClick={() => readOrderNotices([order.id])}>{order.id} · {order.customer}</Link>
        <div className="text-muted-foreground">{order.phone} · {order.status}</div>
        <Button variant="outline" size="sm" className="mt-2 h-7 text-xs" onClick={() => confirmOrderPrinted(order.id)}>Потвърди: Разпечатана</Button>
      </div>)}{unprinted.length > 0 && <p className="border-b border-border px-3 py-2 text-[11px] text-muted-foreground">Примерни поръчки · потвърдете след действителен печат. Потвърждението важи само за текущата сесия.</p>}{notices.map(n => <div key={n.id} className={`border-b border-border px-3 py-2 text-xs ${n.read ? 'opacity-60' : ''}`}>
        <div className="flex justify-between gap-2"><strong className={n.kind === 'out' ? 'text-destructive' : 'text-warning'}>{n.kind === 'out' ? 'Изчерпана свободна наличност' : 'Намаляваща наличност'}</strong>{!n.read && <button type="button" className="text-primary hover:underline" onClick={() => markNoticeRead(n.id)}>Прочетено</button>}</div>
        <Link to="/reports/low-stock" search={{ sku: n.sku }} className="font-semibold text-primary hover:underline" onClick={() => markNoticeRead(n.id)}>{n.name}</Link>
        <div className="text-muted-foreground">Склад: {LOW_STOCK_WAREHOUSE} · Общо: {n.reference} бр. · Резервирани: {n.reserved} бр. · Свободни: {n.free} бр. ({n.percent}%)</div>
      </div>)}{!notices.length && !unprinted.length && <p className="p-3 text-xs text-muted-foreground">Няма нови известия.</p>}</div>
    </PopoverContent></Popover>;
}
