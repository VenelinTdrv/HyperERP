import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronDown, Download, Search, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { WorkspaceShell } from '@/components/workspace-shell';
import { REPORTS } from '@/lib/reports-data';
import { currentMonthRange } from '@/lib/staff-turnover';
import { clientTurnoverOrders, clientTurnoverRows, type ClientTurnoverRow } from '@/lib/client-turnover';
import type { ClientKind } from '@/lib/clients-store';

const money = (value: number) => new Intl.NumberFormat('bg-BG', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(value);
const bgDate = (value: string) => value ? value.split('-').reverse().join('.') : '…';

export function ClientTurnoverReport({ today = new Date() }: { today?: Date }) {
  const orders = useMemo(() => clientTurnoverOrders(today), [today]);
  const initial = currentMonthRange(today);
  const [kind, setKind] = useState<ClientKind>('company');
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);
  const q = query.trim().toLocaleLowerCase('bg-BG');
  const clients = clientTurnoverRows(orders, today, from, to).filter(row => row.clientKind === kind);
  const rows = clients.filter(row => !q || row.name.toLocaleLowerCase('bg-BG').includes(q)).sort((a, b) => b.period - a.period);
  const suggestions = clients.filter(row => !q || row.name.toLocaleLowerCase('bg-BG').includes(q));
  const allLabel = kind === 'company' ? 'Всички юридически лица' : 'Всички физически лица';
  const options = ['', ...suggestions.map(client => client.name)];
  const choose = (name: string) => { setQuery(name); setOpen(false); setActive(-1); };
  const changeKind = (value: ClientKind) => { setKind(value); choose(''); };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') { setOpen(false); setActive(-1); }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      setActive(index => (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
    }
    const option = options[active];
    if (event.key === 'Enter' && open && option !== undefined) { event.preventDefault(); choose(option); }
  };
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => { if (!boxRef.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);
  useEffect(() => {
    if (active >= 0) document.getElementById(`turnover-client-${active}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [active]);
  const total = rows.reduce((acc, row) => ({ month: acc.month + row.month, year: acc.year + row.year, period: acc.period + row.period }), { month: 0, year: 0, period: 0 });
  const headers = ['Клиент', 'Текущ месец', 'Текуща година', 'Избран период'];
  const line = (row: Pick<ClientTurnoverRow, 'month' | 'year' | 'period'>, name: string) => [name, money(row.month), money(row.year), money(row.period)];
  const exportCsv = () => {
    const data = [[`Вид клиент: ${kind === 'company' ? 'Юридически лица' : 'Физически лица'}`], [`Избран период: ${bgDate(from)} – ${bgDate(to)}`], headers, ...rows.map(row => line(row, row.name)), line(total, 'Общо')];
    const csv = '\uFEFF' + data.map(line => line.map(value => `"${value.replaceAll('"', '""')}"`).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'oborot-po-klienti.csv'; link.click(); URL.revokeObjectURL(url);
  };
  const reset = () => { setKind('company'); setFrom(initial.from); setTo(initial.to); choose(''); };
  return <WorkspaceShell active={REPORTS.clientTurnover}><div className="page-content orders-content deliveries-content">
    <div className="page-heading"><h1>{REPORTS.clientTurnover}</h1><Button variant="outline" size="icon" aria-label="Експорт в Excel" title="Експорт в Excel" onClick={exportCsv}><Download /></Button></div>
    <div className="reports-filters !grid-cols-1 min-[701px]:!grid-cols-[minmax(0,240px)_170px_140px_140px_auto] min-[701px]:items-center min-[701px]:justify-start">
      <div className="reports-combobox" ref={boxRef}>
        <div className="search-box"><Search /><input className="search-input" role="combobox" aria-label="Търсене по клиент" aria-expanded={open} aria-haspopup="listbox" aria-controls="turnover-clients" aria-autocomplete="list" aria-activedescendant={open && active >= 0 ? `turnover-client-${active}` : undefined} placeholder={allLabel} autoComplete="off" value={query} onFocus={() => setOpen(true)} onChange={event => { setQuery(event.target.value); setActive(-1); setOpen(true); }} onKeyDown={onKeyDown} /><Button type="button" variant="ghost" size="icon" className="reports-combobox-caret" aria-label={open ? 'Затвори списъка' : 'Отвори списъка'} title={open ? 'Затвори списъка' : 'Отвори списъка'} onClick={() => { setOpen(value => !value); setActive(-1); }}><ChevronDown /></Button></div>
        {open && <div className="reports-combobox-panel" id="turnover-clients" role="listbox" aria-label="Клиенти">
          <Button type="button" variant="ghost" role="option" id="turnover-client-0" aria-selected={query === ''} className={`reports-combobox-option h-auto whitespace-normal ${active === 0 ? 'is-active' : ''}`} onClick={() => choose('')}><span>{allLabel}</span></Button>
          {suggestions.map((client, index) => <Button key={client.id} type="button" variant="ghost" role="option" id={`turnover-client-${index + 1}`} aria-selected={query === client.name} className={`reports-combobox-option h-auto whitespace-normal ${active === index + 1 ? 'is-active' : ''}`} onClick={() => choose(client.name)}><span>{client.name}<small>{client.identifier}</small></span></Button>)}
          {!suggestions.length && <p className="reports-combobox-empty">Няма намерени клиенти.</p>}
        </div>}
      </div>
      <div className="field"><select aria-label="Вид клиент" value={kind} onChange={event => changeKind(event.target.value as ClientKind)}><option value="company">Юридически лица</option><option value="person">Физически лица</option></select></div>
      <div className="field"><input type="date" aria-label="Период от" value={from} max={to || undefined} onChange={event => setFrom(event.target.value)} /></div>
      <div className="field"><input type="date" aria-label="Период до" value={to} min={from || undefined} onChange={event => setTo(event.target.value)} /></div>
      <Button variant="outline" onClick={reset}><X />Изчисти</Button>
    </div>
    <section className="delivery-list" aria-label={REPORTS.clientTurnover}>
      <div className="delivery-list-heading"><h2>Избран период: {bgDate(from)} – {bgDate(to)}</h2><span className="text-muted-foreground text-xs">Оборот по минимални цени</span></div>
      <div className="delivery-table-scroll"><table className="delivery-table orders-table"><thead><tr>{headers.map((header, index) => <th key={header} className={index ? 'text-right' : undefined}>{header}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.id}><td><div className="font-semibold">{row.name}</div><div className="text-xs text-muted-foreground">{row.identifier}</div></td><td className="text-right tabular-nums">{money(row.month)}</td><td className="text-right tabular-nums">{money(row.year)}</td><td className="text-right tabular-nums font-semibold text-primary">{money(row.period)}</td></tr>)}</tbody>
        {rows.length > 0 && <tfoot><tr className="font-bold border-t-2 border-border"><td>Общо</td><td className="text-right tabular-nums">{money(total.month)}</td><td className="text-right tabular-nums">{money(total.year)}</td><td className="text-right tabular-nums text-primary">{money(total.period)}</td></tr></tfoot>}
      </table></div>
      {!rows.length && <div className="delivery-empty"><Search size={28} /><h3>Няма намерени клиенти</h3><Button variant="outline" onClick={reset}>Изчисти</Button></div>}
    </section>
    <div className="demo-caption mt-4"><ShieldCheck size={13} />Примерни данни · оборот = количество × минимална цена; броят се само доставени и платени поръчки</div>
  </div></WorkspaceShell>;
}
