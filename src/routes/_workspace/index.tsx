import { useSuspenseQuery } from '@tanstack/react-query';
import { erpListsQuery } from '@/lib/erp-query';
import { DataLoadError } from '@/components/data-load-error';
import { orderFromDatabase, saleFromDatabase, categoryPathFromDatabase } from '@/lib/erp-adapters';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { Ban, CheckCircle2, ClipboardList, Clock3, Eye, FileSpreadsheet, FileText, Info, MoreVertical, PackageCheck, Pencil, Plus, Printer, Search, ShieldCheck, Truck, X } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { WorkspaceShell } from '@/components/workspace-shell';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/pagination';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import perfume from '@/assets/perfume.jpg';
import { SELLERS, sellerByOrder } from '@/lib/sellers';
import { generateDemoInvoice, selectedInvoiceSale } from '@/lib/invoices-store';
import { usePayments, receivedSalePayments } from '@/lib/payments-store';

export const Route = createFileRoute('/_workspace/')({
 head: () => ({ meta: [
  { title: 'HyperERP · Продажби' },
  { name: 'description', content: 'Списък с всички продажби на козметика в HyperERP.' },
  { property: 'og:title', content: 'HyperERP · Продажби' },
  { property: 'og:description', content: 'Всички продажби с клиенти, продукти, доставка и статус.' },
  { property: 'og:type', content: 'website' },
  { name: 'twitter:card', content: 'summary_large_image' },
 ] }),
 loader: async ({ context }) => { await context.queryClient.ensureQueryData(erpListsQuery); },
 errorComponent: DataLoadError,
 notFoundComponent: DataLoadError,
 component: Sales,
});

type Status = 'Необработена'|'Обработена'|'Изпратена'|'Доставена'|'Отказана';
const statuses: Status[] = ['Необработена','Обработена','Изпратена','Доставена','Отказана'];
type Order = { id: string; status: Status; customer: string; phone: string; city: string; address: string; courier: string; created: string; product: string; quantity: number; price: number; shipping: number; influencer?: string; processed?: string; processedBy?: string; createdBy?: string; payment?: string | undefined; receivedAmount?: number; paymentAuthors?: string };
const ADMIN = 'Венелин Тодоров';
const demoSales: Order[] = [
 { id:'ORD-0024', status:'Необработена', customer:'Мария Иванова', phone:'0888 123 456', city:'София', address:'ул. „Оборище“ 12', courier:'Еконт', created:'2026-10-14', product:'Rose Élixir', quantity:2, price:49, shipping:4.9 },
 { id:'ORD-0023', status:'Обработена', customer:'Елена Петрова', phone:'0888 234 567', city:'Пловдив', address:'Офис · Център', courier:'Спиди', created:'2026-10-14', product:'Velvet Bloom', quantity:1, price:69, shipping:4.9, processed:'2026-10-14T15:10:00', processedBy:ADMIN  }, { id:'ORD-0022', status:'Изпратена', customer:'Иван Георгиев', phone:'0888 345 678', city:'Варна', address:'Офис · Център', courier:'Еконт', created:'2026-10-13', product:'Pure Essence', quantity:3, price:35, shipping:4.9, processed:'2026-10-13T16:20:00', processedBy:ADMIN  }, { id:'ORD-0021', status:'Доставена', customer:'Десислава Николова', phone:'0888 456 789', city:'София', address:'ул. „Искър“ 18', courier:'Спиди', created:'2026-10-13', product:'Rose Élixir', quantity:1, price:49, shipping:4.9, processed:'2026-10-13T17:05:00', processedBy:ADMIN  }, { id:'ORD-0020', status:'Отказана', customer:'Петър Димитров', phone:'0888 567 890', city:'Бургас', address:'Офис · Център', courier:'Еконт', created:'2026-10-12', product:'Velvet Bloom', quantity:2, price:69, shipping:4.9 },
 { id:'ORD-0019', status:'Доставена', customer:'Анна Стоянова', phone:'0888 678 901', city:'Пловдив', address:'Офис · Център', courier:'Спиди', created:'2026-10-12', product:'Pure Essence', quantity:1, price:35, shipping:4.9, processed:'2026-10-12T14:45:00', processedBy:ADMIN  }, { id:'ORD-0018', status:'Обработена', customer:'Стефан Колев', phone:'0888 789 012', city:'София', address:'Офис · Младост 4', courier:'Еконт', created:'2026-10-11', product:'Hydra Cream', quantity:2, price:29, shipping:4.9, processed:'2026-10-11T12:30:00', processedBy:ADMIN  }, { id:'ORD-0017', status:'Изпратена', customer:'Румяна Дончева', phone:'0888 890 123', city:'Варна', address:'ул. „Чаталджа“ 7', courier:'Спиди', created:'2026-10-11', product:'Rose Élixir', quantity:1, price:49, shipping:4.9, processed:'2026-10-11T15:55:00', processedBy:ADMIN  }, { id:'ORD-0016', status:'Доставена', customer:'Кирил Атанасов', phone:'0888 901 234', city:'Русе', address:'Офис · Център', courier:'Еконт', created:'2026-10-10', product:'Velvet Bloom', quantity:3, price:69, shipping:4.9, processed:'2026-10-10T13:15:00', processedBy:ADMIN  }, { id:'ORD-0015', status:'Отказана', customer:'Ирина Георгиева', phone:'0888 012 345', city:'София', address:'ул. „Христо Ботев“ 31', courier:'Спиди', created:'2026-10-10', product:'Pure Essence', quantity:2, price:35, shipping:4.9 },
];
// Each sale is credited to the seller of the order with that number (see src/lib/sellers).
export const initialRows: Order[] = demoSales.map(row => { const seller = sellerByOrder[row.id]; return seller ? { ...row, influencer: seller } : row; });
export type SaleFilter = { search:string; status:string; city:string; courier:string; from:string; to:string; seller:string };
export const emptyFilters: SaleFilter = { search:'', status:'', city:'', courier:'', from:'', to:'', seller:'' };
// A sale passes when the free-text search, settlement, courier and date range all match — and,
// once a person is picked in „Всички инфлуенсъри и търговци", the sale is credited to them.
export const saleMatches = (row: Order, f: SaleFilter) =>
 `${row.id} ${row.customer} ${row.phone} ${row.phone.replaceAll(' ', '')} ${row.product}`.toLowerCase().includes(f.search.trim().toLowerCase())
 && (!f.city || row.city === f.city) && (!f.courier || row.courier === f.courier)
 && (!f.seller || row.influencer === f.seller)
 && (!f.from || row.created >= f.from) && (!f.to || row.created <= f.to);
// Counts per seller for the „Всички инфлуенсъри и търговци" labels: sales and share of all
// sellers, over the same filters but ignoring the chosen person so the numbers stay stable.
export const sellerShare = (rows: Order[], f: SaleFilter) => { const st = rows.filter(r => saleMatches(r, { ...f, seller: '' })); const totals = SELLERS.map(s => ({ id: s.id, count: st.filter(r => r.influencer === s.id).length })); const all = totals.reduce((a, r) => a + r.count, 0); return Object.fromEntries(totals.map(r => [r.id, { count: r.count, pct: all ? (r.count / all * 100).toFixed(1) : '0' }])) as Record<string, { count: number; pct: string }>; };
const money = (value:number) => `${value.toLocaleString('bg-BG', { minimumFractionDigits:2, maximumFractionDigits:2 })} €`;
const date = (value:string) => new Date(`${value}T12:00:00`).toLocaleDateString('bg-BG');
const dateTime = (value:string) => { const d = new Date(value); return `${d.toLocaleDateString('bg-BG')} · ${d.toLocaleTimeString('bg-BG',{hour:'2-digit',minute:'2-digit'})}`; };
const tone: Record<Status,string> = { 'Необработена':'pending','Обработена':'transit','Изпратена':'transit','Доставена':'received','Отказана':'cancelled' };
function OrderStatus({status}:{status:Status}) { return <span className={`delivery-status ${tone[status]}`}><span/>{status}</span>; }
const esc=(s:string)=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]??c));
function tableHtml(list:Order[]){
 const head=['Поръчка','Статус','Клиент','Телефон','Доставка','Общо с ДДС','Плащане','Създадена','Обработена от'];
 return `<table border="1" cellpadding="4" style="border-collapse:collapse;font-family:sans-serif;font-size:11px"><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${list.map(r=>`<tr><td>${esc(r.id)}</td><td>${r.status}</td><td>${esc(r.customer)}</td><td>${esc(r.phone)}</td><td>${esc(r.city)} · ${esc(r.courier)} · ${esc(r.address)}</td><td>${money(r.quantity*r.price+r.shipping)}</td><td>${money(r.receivedAmount ?? 0)} / ${esc(r.paymentAuthors ?? '—')}</td><td>${date(r.created)}</td><td>${r.processed ? dateTime(r.processed) + ' / ' + esc(r.processedBy ?? ADMIN) : '—'}</td></tr>`).join('')}</tbody></table>`;
}

function Sales() {
 const [filters, setFilters] = useState(emptyFilters);
 const [sort, setSort] = useState('newest');
 const [page, setPage] = useState(1);
 const [pageSize, setPageSize] = useState(25);
  const [selected, setSelected] = useState<Order|null>(null);
  const navigate = useNavigate();
  const { data } = useSuspenseQuery(erpListsQuery);
  const paymentByNumber = Object.fromEntries(data.orders.map(o => [o.order_number, o.payment_method]));
  const payments = usePayments();
  const rows: Order[] = data.sales.map(sale => {
   const received = receivedSalePayments(payments, sale.sale_number);
   return { ...saleFromDatabase(sale), payment: paymentByNumber[sale.sale_number], receivedAmount: received.amount, paymentAuthors: received.authors };
  });
 const [selection, setSelection] = useState<string[]>([]);
 const filter = (key:keyof typeof filters, value:string) => { setFilters(prev => ({...prev, [key]:value})); setPage(1); };
 const clear = () => { setFilters(emptyFilters); setPage(1); };
 const base = rows.filter(row => saleMatches(row, filters));
 const filtered = base.filter(row => !filters.status || row.status === filters.status)
  .sort((a,b) => sort === 'oldest' ? a.id.localeCompare(b.id) : b.id.localeCompare(a.id));
 const tiles = [
  { label:'Всички', status:'', Icon:ClipboardList, tone:'neutral' },
  { label:'Необработена', status:'Необработена', Icon:Clock3, tone:'pending' },
  { label:'Обработена', status:'Обработена', Icon:CheckCircle2, tone:'info' },
  { label:'Изпратена', status:'Изпратена', Icon:Truck, tone:'info' },
  { label:'Доставена', status:'Доставена', Icon:PackageCheck, tone:'success' },
  { label:'Отказана', status:'Отказана', Icon:Ban, tone:'danger' },
 ] as const;
 const tileValue = (status:string) => status ? base.filter(row=>row.status===status).length : base.length;
 const pages = Math.max(1, Math.ceil(filtered.length/(pageSize||filtered.length||1)));
 const current = Math.min(page, pages);
 const visible = pageSize ? filtered.slice((current-1)*pageSize, current*pageSize) : filtered;
 const pageIds = visible.map(row=>row.id);
 const allSelected = pageIds.length>0 && pageIds.every(id=>selection.includes(id));
 const someSelected = !allSelected && pageIds.some(id=>selection.includes(id));
 const toggleAll = () => setSelection(prev => allSelected ? prev.filter(id=>!pageIds.includes(id)) : Array.from(new Set([...prev, ...pageIds])));
 const toggleRow = (id:string) => setSelection(prev => prev.includes(id) ? prev.filter(item=>item!==id) : [...prev, id]);
 const invoiceSale = selectedInvoiceSale(selection, filtered);
 const generateInvoice = () => {
  if (!invoiceSale) return;
  const invoice = generateDemoInvoice(selection, filtered);
  toast.success(`Примерна фактура ${invoice.id} · само за текущата сесия`);
  setSelection([]);
  void navigate({ to: '/invoices' });
 };
 const activeFilters = Object.values(filters).filter(Boolean).length;
 const share = sellerShare(rows, filters);
 const exportXls=()=>{const html=`<html><head><meta charset="utf-8"></head><body>${tableHtml(filtered)}</body></html>`;const blob=new Blob(['\ufeff'+html],{type:'application/vnd.ms-excel'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='prodazhbi.xls';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);};
 const exportPdf=()=>{const w=window.open('','_blank');if(!w)return;w.document.write(`<html><head><meta charset="utf-8"><title>Продажби</title><style>@page{size:A4 landscape;margin:12mm}</style></head><body><h2 style="font-family:sans-serif">Продажби</h2>${tableHtml(filtered)}<script>window.onload=()=>window.print()<\/script></body></html>`);w.document.close();};
 const exportPrint = exportPdf;
 return <WorkspaceShell active="Продажби"><div className="page-content deliveries-content orders-content">
  <div className="page-heading deliveries-heading sales-heading"><div className="heading-title"><h1>Продажби<TooltipProvider><Tooltip><TooltipTrigger asChild><button type="button" className="orders-info" aria-label="Какво показва списъкът"><Info/></button></TooltipTrigger><TooltipContent className="max-w-60 text-center">Списъкът показва продажбите по статус — избери плочка (Всички, Необработена, Обработена, Изпратена, Доставена или Отказана), за да филтрираш. По подразбиране е избрано „Всички".</TooltipContent></Tooltip></TooltipProvider></h1></div><div className="delivery-overview" aria-label="Броячи по статус">{tiles.map(t=><Button key={t.label} variant="ghost" className={`delivery-metric orders-metric tone-${t.tone} ${filters.status===t.status?'is-selected':''}`} aria-pressed={filters.status===t.status} onClick={()=>{filter('status',t.status);}}><span className="metric-icon"><t.Icon size={14}/></span><span className="metric-copy"><span>{t.label}</span><strong>{tileValue(t.status)}</strong></span></Button>)}</div><div className="flex gap-2 flex-wrap"><Button variant="outline" size="icon" aria-label="Печат" title="Печат" onClick={exportPrint}><Printer/></Button><Button variant="outline" size="icon" aria-label="Експорт в PDF" title="Експорт в PDF" onClick={exportPdf}><FileText className="text-destructive"/></Button><Button variant="outline" size="icon" aria-label="Експорт в XLS" title="Експорт в XLS" onClick={exportXls}><FileSpreadsheet className="text-primary"/></Button><Button asChild className="delivery-add"><Link to="/sales/new"><Plus/>Нова поръчка</Link></Button></div></div>
  <div className="delivery-filters"><div className="delivery-filter-primary">
   <div className="search-box"><Search/><input aria-label="Търси поръчка" className="search-input" placeholder="Номер, клиент, телефон или продукт…" value={filters.search} onChange={e=>filter('search',e.target.value)}/></div>
   <div className="field"><label htmlFor="orders-from" className="sr-only">Създадена от</label><input id="orders-from" type="date" aria-label="Създадена от дата" title="От дата" value={filters.from} max={filters.to||undefined} onChange={e=>filter('from',e.target.value)}/></div>
   <div className="field"><label htmlFor="orders-to" className="sr-only">Създадена до</label><input id="orders-to" type="date" aria-label="Създадена до дата" title="До дата" value={filters.to} min={filters.from||undefined} onChange={e=>filter('to',e.target.value)}/></div>
   <div className="field"><label htmlFor="orders-status" className="sr-only">Статус</label><select id="orders-status" value={filters.status} onChange={e=>filter('status',e.target.value)}><option value="">Всички статуси</option>{statuses.map(s=><option key={s}>{s}</option>)}</select></div>
   <div className="field"><label htmlFor="orders-courier" className="sr-only">Куриер</label><select id="orders-courier" value={filters.courier} onChange={e=>filter('courier',e.target.value)}><option value="">Всички куриери</option><option>Еконт</option><option>Спиди</option></select></div>
   <div className="field"><label htmlFor="orders-city" className="sr-only">Населено място</label><select id="orders-city" aria-label="Населено място" title="Населено място" value={filters.city} onChange={e=>filter('city',e.target.value)}><option value="">Населени места</option>{Array.from(new Set(rows.map(row=>row.city))).map(city=><option key={city}>{city}</option>)}</select></div>
   <div className="field"><label htmlFor="sales-seller" className="sr-only">Инфлуенсър / Търговец</label><select id="sales-seller" aria-label="Инфлуенсър / Търговец" title="Инфлуенсър / Търговец" value={filters.seller} onChange={e=>filter('seller',e.target.value)}><option value="">Всички инфлуенсъри и търговци</option>{SELLERS.map(s=><option key={s.id} value={s.id}>{s.id} · {s.type} · {(share[s.id]?.count ?? 0)} {(share[s.id]?.count ?? 0)===1?'продажба':'продажби'} · {(share[s.id]?.pct ?? '0')}%</option>)}</select></div>
  </div>{activeFilters>0&&<div className="delivery-filter-state"><span>{filtered.length} намерени поръчки</span><Button variant="ghost" size="sm" onClick={clear}><X/>Изчисти филтрите</Button></div>}</div>
  <section className="delivery-list" aria-label="Списък с продажби"><div className="delivery-list-heading"><h2>Списък с продажби <span>{filtered.length}</span></h2><div className="field"><label className="sr-only" htmlFor="orders-sort">Подреждане</label><select id="orders-sort" value={sort} onChange={e=>{setSort(e.target.value);setPage(1);}}><option value="newest">Най-новите първо</option><option value="oldest">Най-старите първо</option></select></div></div>
   <div className="delivery-table-scroll"><table className="delivery-table orders-table"><thead><tr><th className="row-select-cell"><Checkbox aria-label="Избери всички поръчки на страницата" checked={allSelected?true:someSelected?'indeterminate':false} onCheckedChange={()=>toggleAll()}/></th><th>Поръчка</th><th>Статус</th><th>Клиент</th><th>Доставка</th><th>Общо с ДДС</th><th>Плащане</th><th>Създадена</th><th>Обработена от</th><th className="delivery-head-center">Действия</th><th className="delivery-head-center">Виж</th></tr></thead><tbody>{visible.map(row=><tr key={row.id} data-selected={selection.includes(row.id)}>
    <td className="row-select-cell"><Checkbox aria-label={`Избери поръчка ${row.id}`} checked={selection.includes(row.id)} onCheckedChange={()=>toggleRow(row.id)}/></td><td><Button variant="link" className="delivery-id" onClick={()=>setSelected(row)}>{row.id}</Button><span className="delivery-cell-sub">{row.quantity} бр. · {row.product}</span></td><td><OrderStatus status={row.status}/></td><td><strong className="delivery-supplier">{row.customer}</strong><span className="delivery-cell-sub">{row.phone}</span></td><td>{row.city}<span className="delivery-cell-sub">{row.courier} · {row.address}</span></td><td className="font-semibold">{money(row.quantity*row.price+row.shipping)}</td><td><strong className="block whitespace-nowrap">{money(row.receivedAmount ?? 0)}</strong><span className="delivery-cell-sub" title="Добавил плащането">{row.paymentAuthors ?? '—'}</span></td><td>{date(row.created)}<span className="delivery-cell-sub">{row.createdBy || '—'}</span></td><td>{row.processed?<>{dateTime(row.processed)}<span className="delivery-cell-sub">{row.processedBy ?? ADMIN}</span></>:<span className="delivery-cell-sub">—</span>}</td><td><div className="delivery-row-actions"><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Операции ${row.id}`} title="Операции"><MoreVertical/></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem disabled={!invoiceSale || invoiceSale.id !== row.id} onSelect={generateInvoice}><FileText/>Генериране на фактура</DropdownMenuItem><DropdownMenuItem disabled><Pencil/>Отвори и редактирай</DropdownMenuItem><DropdownMenuItem disabled><CheckCircle2/>Маркирай като обработена</DropdownMenuItem><DropdownMenuItem className="text-destructive" disabled><Ban/>Анулирай</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div></td><td><div className="delivery-row-actions"><Button variant="ghost" size="icon" aria-label={`Преглед ${row.id}`} title="Преглед на поръчката" onClick={()=>setSelected(row)}><Eye/></Button></div></td>
   </tr>)}</tbody></table></div>
   {visible.length===0&&<div className="delivery-empty"><ClipboardList size={32}/><h3>Няма намерени поръчки</h3><p>Няма необработени поръчки за избраните филтри.</p><Button variant="outline" onClick={clear}><X/>Изчисти филтрите</Button></div>}
   {selection.length>0&&<div className="article-selection"><span>{selection.length} {selection.length===1?'избрана продажба':'избрани продажби'}</span><DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="sm"><MoreVertical/>Действия</Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem disabled={!invoiceSale} onSelect={generateInvoice}><FileText/>Генериране на фактура</DropdownMenuItem></DropdownMenuContent></DropdownMenu><Button variant="ghost" size="sm" onClick={()=>setSelection([])}><X/>Изчисти избора</Button></div>}
      <Pagination total={filtered.length} page={page} pageSize={pageSize} onPage={setPage} onPageSize={setPageSize} noun="поръчки" id="sales-page-size" />
  </section><div className="demo-caption mt-4"><ShieldCheck size={13}/>Примерни продажби · фактурите са само за текущата сесия</div>
 </div><Dialog open={selected!==null} onOpenChange={open=>{if(!open)setSelected(null);}}><DialogContent className="max-w-xl max-h-[90dvh] overflow-y-auto">{selected&&<><DialogHeader><DialogTitle>Поръчка {selected.id}</DialogTitle><DialogDescription>Примерна продажба</DialogDescription></DialogHeader><OrderStatus status={selected.status}/><dl className="delivery-details">{[['Клиент',selected.customer],['Телефон',selected.phone],['Населено място',selected.city],['Куриер',selected.courier],['Адрес / офис',selected.address],['Създадена на',date(selected.created)],['Постъпила сума',money(selected.receivedAmount ?? 0)],['Добавил плащането',selected.paymentAuthors ?? '—'],['Обработена от',selected.processed?`${dateTime(selected.processed)} / ${selected.processedBy ?? ADMIN}`:'—']].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><div className="delivery-detail-product"><img src={perfume} alt="Примерен парфюм"/><div><strong>{selected.product}</strong><p>{selected.quantity} бр. × {money(selected.price)}</p></div><strong className="ml-auto">{money(selected.quantity*selected.price)}</strong></div><dl className="delivery-details"><div><dt>Доставка</dt><dd>{money(selected.shipping)}</dd></div><div><dt>Общо с ДДС</dt><dd>{money(selected.quantity*selected.price+selected.shipping)}</dd></div></dl><Button variant="outline" onClick={()=>setSelected(null)}>Затвори</Button></>}</DialogContent></Dialog></WorkspaceShell>;
}