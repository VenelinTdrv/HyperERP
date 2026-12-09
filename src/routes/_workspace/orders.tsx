import { useSessionAddedArticles } from '@/lib/article-labels';
import { orderLabels, labelHtml, printProductLabels } from '@/lib/order-label';
import { useSuspenseQuery } from '@tanstack/react-query';
import { erpListsQuery } from '@/lib/erp-query';
import { DataLoadError } from '@/components/data-load-error';
import { orderFromDatabase, saleFromDatabase, categoryPathFromDatabase } from '@/lib/erp-adapters';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { CheckCircle2, ClipboardList, Clock3, Info, MoreVertical, NotebookPen, Pencil, Ban, Eye, FileSpreadsheet, FileText, Plus, Printer, Tags, Search, ShieldCheck, User, X } from 'lucide-react';
import { WorkspaceShell } from '@/components/workspace-shell';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/pagination';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Checkbox } from '@/components/ui/checkbox';
import perfume from '@/assets/perfume.jpg';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { ORDER_STATUSES, type Order, type OrderStatus, useOrders, setOrderStatus, total, itemCount, ADMIN } from '@/lib/orders-store';
import { openOrderBlank, downloadOrderBlankPdf } from '@/lib/order-blank';
import { generateInvoiceFromOrder } from '@/lib/invoices-store';
import { SELLERS, sellerType, ASSISTANTS, assistantWorksFor } from '@/lib/sellers';

export const Route = createFileRoute('/_workspace/orders')({
 head: () => ({ meta: [
  { title: 'HyperERP · Необработени поръчки' },
  { name: 'description', content: 'Списък с необработени поръчки за козметика в HyperERP.' },
  { property: 'og:title', content: 'HyperERP · Необработени поръчки' },
  { property: 'og:description', content: 'Клиенти, продукти и доставка за поръчки в статус Необработена.' },
  { property: 'og:type', content: 'website' },
  { name: 'twitter:card', content: 'summary_large_image' },
 ] }),
 loader: async ({ context }) => { await context.queryClient.ensureQueryData(erpListsQuery); },
 errorComponent: DataLoadError,
 notFoundComponent: DataLoadError,
 component: Orders,
});

export type OrderFilter = { search:string; city:string; courier:string; from:string; to:string; seller:string };
export const emptyFilters: OrderFilter = { search:'', city:'', courier:'', from:'', to:'', seller:'' };
// Who the screen is previewed as: „Админ" sees every order, „Инфлуенсър" sees only the orders
// credited to the chosen person, „Асистент" sees the orders of the influencer they work for.
export type OrderView = 'admin' | 'influencer' | 'assistant';
export const INFLUENCERS = SELLERS.filter(s => s.type === 'Инфлуенсър').map(s => s.id);
// The person whose orders the list keeps: nobody in particular for the admin,
// the chosen influencer — or the influencer behind the chosen assistant — otherwise.
export const viewSeller = (view: OrderView, person: string) =>
  view === 'admin' ? '' : view === 'assistant' ? assistantWorksFor(person) : person;
// Orders an assistant enters are not submitted for processing yet: in the assistant preview
// every „Необработена" order reads „Записана" instead.
export const displayStatus = (view: OrderView, status: string) =>
  view === 'assistant' && status === 'Необработена' ? 'Записана' : status;
// The status choices the screen offers: the assistant's queue has no „Необработена" — what they
// saved already reads „Записана" — while the admin and the influencer can pick any of the four.
export const statusOptions = (view: OrderView): OrderStatus[] =>
  view === 'assistant' ? ORDER_STATUSES.filter(s => s !== 'Необработена') : [...ORDER_STATUSES];
// Tile look per status: „Записана" is an order that is only saved so far, so it reads blue
// rather than the yellow warning of an order waiting in the queue.
const TILE_META: Record<OrderStatus, { Icon: typeof ClipboardList; tone: string }> = {
  'Записана': { Icon: NotebookPen, tone: 'info' },
  'Необработена': { Icon: Clock3, tone: 'pending' },
  'Обработена': { Icon: CheckCircle2, tone: 'success' },
  'Анулирана': { Icon: Ban, tone: 'danger' },
};
// A row passes when the free-text search, settlement, courier and date range all match — and,
// once a person is picked in „Всички инфлуенсъри и търговци", the order is credited to them.
export const orderMatches = (row: Order, f: OrderFilter) =>
 `${row.id} ${row.customer} ${row.phone} ${row.phone.replaceAll(' ', '')} ${row.items.map(i=>i.name).join(' ')}`.toLowerCase().includes(f.search.trim().toLowerCase())
 && (!f.city || row.city === f.city) && (!f.courier || row.courier === f.courier)
 && (!f.seller || row.influencer === f.seller)
 && (!f.from || row.created >= f.from) && (!f.to || row.created <= f.to);
// Counts per seller for the „Всички инфлуенсъри и търговци" labels: orders and share of all
// sellers, over the same filters but ignoring the chosen person so the numbers stay stable.
export const sellerShare = (rows: Order[], f: OrderFilter) => { const st = rows.filter(r => orderMatches(r, { ...f, seller: '' })); const totals = SELLERS.map(s => ({ id: s.id, count: st.filter(r => r.influencer === s.id).length })); const all = totals.reduce((a, r) => a + r.count, 0); return Object.fromEntries(totals.map(r => [r.id, { count: r.count, pct: all ? (r.count / all * 100).toFixed(1) : '0' }])) as Record<string, { count: number; pct: string }>; };
const money = (value:number) => `${value.toLocaleString('bg-BG', { minimumFractionDigits:2, maximumFractionDigits:2 })} €`;
const date = (value:string) => new Date(`${value}T12:00:00`).toLocaleDateString('bg-BG'); const dateTime = (value:string) => { const d = new Date(value); return `${d.toLocaleDateString('bg-BG')} · ${d.toLocaleTimeString('bg-BG',{hour:'2-digit',minute:'2-digit'})}`; };
function OrderStatus({status='Необработена'}:{status?:string}) { const cls = status==='Обработена'?'received':status==='Анулирана'?'cancelled':status==='Записана'?'transit':'pending'; return <span className={`delivery-status ${cls}`}><span/>{status}</span>; }
const esc=(s:string)=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]??c));
function tableHtml(list:Order[], admin=true){
 const head=['Поръчка','Статус','Клиент',...(admin?['Инфлуенсър/Търговец']:[]),'Телефон','Доставка','Общо с ДДС','Създадена',...(admin?['Обработена от']:[])];
 const cells=(r:Order)=>`<td>${esc(r.id)}</td><td>${r.status}</td><td>${esc(r.customer)}</td>${admin?`<td>${esc(r.influencer||'—')}${r.influencer?' · '+sellerType(r.influencer):''}</td>`:''}<td>${esc(r.phone)}</td><td>${esc(r.city)} · ${esc(r.courier)} · ${esc(r.address)}</td><td>${money(total(r))}</td><td>${date(r.created)}</td>${admin?`<td>${r.processed?`${dateTime(r.processed)} / ${r.processedBy||ADMIN}`:'—'}</td>`:''}`;
 return `<table border="1" cellpadding="4" style="border-collapse:collapse;font-family:sans-serif;font-size:11px"><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${list.map(r=>`<tr>${cells(r)}</tr>`).join('')}</tbody></table>`;
}

function Orders() {
 const { data } = useSuspenseQuery(erpListsQuery);
 const rows = data.orders.map(orderFromDatabase);
 const navigate = useNavigate();
 const articleOverrides = useSessionAddedArticles();
 const [labelOpen,setLabelOpen] = useState(false);
 const [filters, setFilters] = useState(emptyFilters);
 const [statusFilter, setStatusFilter] = useState('Необработена');
 const [sort, setSort] = useState('newest');
 const [page, setPage] = useState(1);
 const [pageSize, setPageSize] = useState(25);
 const [selected, setSelected] = useState<Order|null>(null);
  const [selection, setSelection] = useState<string[]>([]);
  const [view, setView] = useState<OrderView>('admin');
  const [asInfluencer, setAsInfluencer] = useState(INFLUENCERS[0] ?? '');
  const [asAssistant, setAsAssistant] = useState<string>(ASSISTANTS[0]?.id ?? '');
  const admin = view === 'admin';
  const asPerson = view === 'assistant' ? asAssistant : asInfluencer;
  const statuses = statusOptions(view);
  const filter = (key:keyof typeof filters, value:string) => { setFilters(prev => ({...prev, [key]:value})); setPage(1); };
  const clear = () => { setFilters(emptyFilters); setPage(1); };
  // Changing the previewed role is a new screen: drop the previous person's selection and go back to the first page.
   const switchView = (next:OrderView) => { setView(next); if (next!=='admin') setFilters(prev => ({...prev, seller:''})); setStatusFilter(next==='admin' ? 'Необработена' : 'Записана'); setSelection([]); setPage(1); };
  const pickPerson = (id:string) => { if (view==='assistant') setAsAssistant(id); else setAsInfluencer(id); setSelection([]); setPage(1); };
  const base = rows.filter(row => orderMatches(row, { ...filters, seller: viewSeller(view, asPerson) }));
 const filtered = base.filter(row => !statusFilter || displayStatus(view, row.status) === statusFilter)
  .sort((a,b) => sort === 'oldest' ? a.id.localeCompare(b.id) : b.id.localeCompare(a.id));
 const pages = Math.max(1, Math.ceil(filtered.length/(pageSize||filtered.length||1)));
 const current = Math.min(page, pages);
 const visible = pageSize ? filtered.slice((current-1)*pageSize, current*pageSize) : filtered;
 const pageIds = visible.map(row=>row.id);
 const allSelected = pageIds.length>0 && pageIds.every(id=>selection.includes(id));
 const someSelected = !allSelected && pageIds.some(id=>selection.includes(id));
 const toggleAll = () => setSelection(prev => allSelected ? prev.filter(id=>!pageIds.includes(id)) : Array.from(new Set([...prev, ...pageIds])));
 const toggleRow = (id:string) => setSelection(prev => prev.includes(id) ? prev.filter(item=>item!==id) : [...prev, id]);
 const activeFilters = Object.values(filters).filter(Boolean).length;
 const share = sellerShare(rows, filters);
  const tiles = [
    { label:'Всички', status:'', Icon:ClipboardList, tone:'neutral' },
    ...statuses.map(s => ({ label:s, status:s, ...TILE_META[s] })),
  ];
 const tileValue = (status:string) => status ? base.filter(row=>displayStatus(view,row.status)===status).length : base.length;
 const exportXls=()=>{const html=`<html><head><meta charset="utf-8"></head><body>${tableHtml(filtered, admin)}</body></html>`;const blob=new Blob(['\ufeff'+html],{type:'application/vnd.ms-excel'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='porachki.xls';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);};
 const selectedOrders=()=>{ const orders = selection.map(id=>rows.find(r=>r.id===id)).filter((o): o is NonNullable<typeof o> => !!o); if (orders.length) return orders; toast.error(selection.length ? 'Избраните поръчки вече не са в списъка.' : 'Изберете поръчки с чекбокса.'); return null; };
 const labelOrders = base.filter(row=>selection.includes(row.id));
 const labelArticles = data.articles.map(a=>articleOverrides.find(saved=>saved.sku===a.sku) ?? {sku:a.sku,name:a.name,brand:'',label:{manufacturer:'',importer:'',origin:'',volume:'',ingredients:'',usage:''}});
 const labels = orderLabels(labelOrders,labelArticles);
 const exportPdf=()=>{ const orders = selectedOrders(); if (orders) downloadOrderBlankPdf(orders); };
 const exportPrint=()=>{ const orders = selectedOrders(); if (orders) openOrderBlank(orders); };
  return <WorkspaceShell active="Поръчки"><div className="page-content deliveries-content orders-content">
  <div className="page-heading deliveries-heading orders-heading"><div className="heading-title"><h1>Поръчки<TooltipProvider><Tooltip><TooltipTrigger asChild><button type="button" className="orders-info" aria-label="Какво показва списъкът"><Info/></button></TooltipTrigger><TooltipContent className="max-w-60 text-center">Списъкът показва поръчките по статус — избери плочка (Всички, Записана, Необработена, Обработена или Анулирана), за да филтрираш. По подразбиране е избрано „Необработена" С „Админ / Инфлуенсър / Асистент“ можеш да видиш екрана и с очите на инфлуенсър или асистент — всеки получава само поръчките на своя инфлуенсър.</TooltipContent></Tooltip></TooltipProvider></h1></div><div className="delivery-overview" aria-label="Броячи по статус">{tiles.map(t=><Button key={t.label} variant="ghost" className={`delivery-metric orders-metric tone-${t.tone} ${statusFilter===t.status?'is-selected':''}`} aria-pressed={statusFilter===t.status} onClick={()=>{setStatusFilter(t.status);setPage(1);}}><span className="metric-icon"><t.Icon size={14}/></span><span className="metric-copy"><span>{t.label}</span><strong>{tileValue(t.status)}</strong></span></Button>)}</div><div className="flex gap-2 flex-wrap"><Button variant="outline" size="icon" aria-label="Печат" title="Печат" onClick={exportPrint}><Printer/></Button><Button variant="outline" size="icon" aria-label="Експорт в PDF" title="Експорт в PDF" onClick={exportPdf}><FileText className="text-destructive"/></Button><Button variant="outline" size="icon" aria-label="Експорт в XLS" title="Експорт в XLS" onClick={exportXls}><FileSpreadsheet className="text-primary"/></Button><Button variant="outline" size="icon" aria-label="Печат на етикет" title="Печат на етикет" disabled={!labelOrders.length} onClick={()=>setLabelOpen(true)}><Tags/></Button><Button asChild className="delivery-add"><Link to="/sales/new"><Plus/>Нова поръчка</Link></Button></div></div>
  <div className="delivery-filters"><div className="delivery-filter-primary"><div className="segmented orders-view" role="group" aria-label="Преглед на екрана"><Button type="button" variant="ghost" className="segment" aria-pressed={admin} title="Админ · вижда всички поръчки" onClick={()=>switchView('admin')}><ShieldCheck size={13}/>Админ</Button><Button type="button" variant="ghost" className="segment" aria-pressed={view==='influencer'} title="Инфлуенсър · вижда само своите поръчки" onClick={()=>switchView('influencer')}><User size={13}/>Инфлуенсър</Button><Button type="button" variant="ghost" className="segment" aria-pressed={view==='assistant'} title="Асистент · вижда поръчките на инфлуенсъра, за когото работи" onClick={()=>switchView('assistant')}><User size={13}/>Асистент</Button></div>{view==='influencer'&&<div className="field"><label htmlFor="orders-as" className="sr-only">Преглед като инфлуенсър</label><select id="orders-as" aria-label="Преглед като инфлуенсър" title="Преглед като инфлуенсър" value={asInfluencer} onChange={e=>pickPerson(e.target.value)}>{INFLUENCERS.map(id=><option key={id} value={id}>{id} · {(share[id]?.count ?? 0)} {(share[id]?.count ?? 0)===1?'поръчка':'поръчки'} · {(share[id]?.pct ?? '0')}%</option>)}</select></div>}{view==='assistant'&&<div className="field"><label htmlFor="orders-as-assistant" className="sr-only">Преглед като асистент</label><select id="orders-as-assistant" aria-label="Преглед като асистент" title="Преглед като асистент" value={asAssistant} onChange={e=>pickPerson(e.target.value)}>{ASSISTANTS.map(a=><option key={a.id} value={a.id}>{a.id} · към {a.worksFor}</option>)}</select></div>}
   <div className="search-box"><Search/><input aria-label="Търси поръчка" className="search-input" placeholder="Номер, клиент, телефон или продукт…" value={filters.search} onChange={e=>filter('search',e.target.value)}/></div>
   <div className="field"><label htmlFor="orders-from-top" className="sr-only">Създадена от</label><input id="orders-from-top" type="date" aria-label="Създадена от дата" title="От дата" value={filters.from} max={filters.to||undefined} onChange={e=>filter('from',e.target.value)}/></div>
   <div className="field"><label htmlFor="orders-to-top" className="sr-only">Създадена до</label><input id="orders-to-top" type="date" aria-label="Създадена до дата" title="До дата" value={filters.to} min={filters.from||undefined} onChange={e=>filter('to',e.target.value)}/></div>
   <div className="field"><label htmlFor="orders-status" className="sr-only">Статус</label><select id="orders-status" value={statusFilter} onChange={e=>{setStatusFilter(e.target.value);setPage(1);}}>{statuses.map(s=><option key={s}>{s}</option>)}</select></div>
   <div className="field"><label htmlFor="orders-courier" className="sr-only">Куриер</label><select id="orders-courier" value={filters.courier} onChange={e=>filter('courier',e.target.value)}><option value="">Всички куриери</option><option>Еконт</option><option>Спиди</option></select></div>
   <div className="field"><label htmlFor="orders-city" className="sr-only">Населено място</label><select id="orders-city" aria-label="Населено място" title="Населено място" value={filters.city} onChange={e=>filter('city',e.target.value)}><option value="">Населени места</option>{Array.from(new Set(rows.map(row=>row.city))).map(city=><option key={city}>{city}</option>)}</select></div>
   {admin&&<div className="field"><label htmlFor="orders-seller" className="sr-only">Инфлуенсър / Търговец</label><select id="orders-seller" aria-label="Инфлуенсър / Търговец" title="Инфлуенсър / Търговец" value={filters.seller} onChange={e=>filter('seller',e.target.value)}><option value="">Всички инфлуенсъри и търговци</option>{SELLERS.map(s=><option key={s.id} value={s.id}>{s.id} · {s.type} · {(share[s.id]?.count ?? 0)} {(share[s.id]?.count ?? 0)===1?'поръчка':'поръчки'} · {(share[s.id]?.pct ?? '0')}%</option>)}</select></div>}
  </div>{(activeFilters>0||!admin)&&<div className="delivery-filter-state"><span>{admin?`${filtered.length} намерени поръчки`:`Преглед като ${view==='assistant'?'асистент':'инфлуенсър'} · ${asPerson}${view==='assistant'?` (към ${assistantWorksFor(asAssistant)})`:''} · ${filtered.length} ${filtered.length===1?'поръчка':'поръчки'}`}</span>{activeFilters>0&&<Button variant="ghost" size="sm" onClick={clear}><X/>Изчисти филтрите</Button>}</div>}</div>
  <section className="delivery-list" aria-label="Списък с поръчки"><div className="delivery-list-heading"><h2>Списък с поръчки <span>{filtered.length}</span></h2><div className="field"><label className="sr-only" htmlFor="orders-sort">Подреждане</label><select id="orders-sort" value={sort} onChange={e=>{setSort(e.target.value);setPage(1);}}><option value="newest">Най-новите първо</option><option value="oldest">Най-старите първо</option></select></div></div>
   <div className="delivery-table-scroll"><table className="delivery-table orders-table"><thead><tr><th className="row-select-cell"><Checkbox aria-label="Избери всички поръчки на страницата" checked={allSelected?true:someSelected?'indeterminate':false} onCheckedChange={()=>toggleAll()}/></th><th>Поръчка</th><th>Статус</th><th>Клиент</th>{admin&&<th>Инфлуенсър/Търговец</th>}<th>Доставка</th><th>Общо с ДДС</th><th>Създадена</th>{admin&&<th>Обработена от</th>}<th className="delivery-head-center">Действия</th><th className="delivery-head-center">Виж</th></tr></thead><tbody>{visible.map(row=><tr key={row.id} data-selected={selection.includes(row.id)}>
    <td className="row-select-cell"><Checkbox aria-label={`Избери поръчка ${row.id}`} checked={selection.includes(row.id)} onCheckedChange={()=>toggleRow(row.id)}/></td><td><Button variant="link" className="delivery-id" onClick={()=>setSelected(row)}>{row.id}</Button><span className="delivery-cell-sub">{itemCount(row)} бр. · {row.items.map(i=>i.name).join(', ')}</span></td><td><OrderStatus status={displayStatus(view,row.status)}/></td><td><strong className="delivery-supplier">{row.customer}</strong><span className="delivery-cell-sub">{row.phone}</span></td>{admin&&<td>{row.influencer?<><strong className="delivery-supplier">{row.influencer}</strong><span className="delivery-cell-sub">{sellerType(row.influencer)}</span></>:<span className="delivery-cell-sub">—</span>}</td>}<td>{row.city}<span className="delivery-cell-sub">{row.courier} · {row.address}</span></td><td className="font-semibold">{money(total(row))}</td><td>{date(row.created)}<span className="delivery-cell-sub">{row.createdBy || '—'}</span></td>{admin&&<td>{row.processed?<>{dateTime(row.processed)}<span className="delivery-cell-sub">{row.processedBy||ADMIN}</span></>:<span className="delivery-cell-sub">—</span>}</td>}<td><div className="delivery-row-actions"><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="text-primary" aria-label={`Операции ${row.id}`} title="Операции"><MoreVertical/></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem disabled><Pencil/>Отвори и редактирай</DropdownMenuItem><DropdownMenuItem onSelect={()=>downloadOrderBlankPdf(row)}><FileText/>Експорт в PDF (бланка)</DropdownMenuItem><DropdownMenuItem onSelect={()=>{const inv=generateInvoiceFromOrder(row);toast.success(`Фактура ${inv.id} е записана във Фактури`);navigate({to:'/invoices'});}}><FileText/>Създай фактура</DropdownMenuItem><DropdownMenuItem disabled><CheckCircle2/>Маркирай като обработена</DropdownMenuItem><DropdownMenuItem className="text-destructive" disabled><Ban/>Анулирай</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div></td><td><div className="delivery-row-actions"><Button variant="ghost" size="icon" aria-label={`Преглед ${row.id}`} title="Преглед на поръчката" onClick={()=>setSelected(row)}><Eye/></Button></div></td>
   </tr>)}</tbody></table></div>
   {visible.length===0&&<div className="delivery-empty"><ClipboardList size={32}/><h3>Няма намерени поръчки</h3><p>Няма поръчки със статус „{statusFilter}" {admin?'за избраните филтри.':`за ${view==='assistant'?assistantWorksFor(asAssistant):asPerson}`}</p><Button variant="outline" onClick={clear}><X/>Изчисти филтрите</Button></div>}
   {selection.length>0&&<div className="article-selection"><span>{selection.length} {selection.length===1?'избрана поръчка':'избрани поръчки'}</span>{admin&&<div className="field"><label className="sr-only" htmlFor="orders-bulk-status">Смени статуса на избраните</label><select id="orders-bulk-status" value="" disabled><option value="" disabled>Смени статуса…</option>{statuses.map(s=><option key={s}>{s}</option>)}</select></div>}<Button variant="ghost" size="sm" onClick={()=>setSelection([])}><X/>Изчисти избора</Button></div>}
      <Pagination total={filtered.length} page={page} pageSize={pageSize} onPage={setPage} onPageSize={setPageSize} noun="поръчки" id="orders-page-size" />
  </section><div className="demo-caption mt-4"><ShieldCheck size={13}/>Примерни поръчки · само преглед</div>
 </div><Dialog open={labelOpen} onOpenChange={setLabelOpen}><DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>Продуктови етикети</DialogTitle><DialogDescription>70 × 50 мм · {labelOrders.map(o=>o.id).join(', ')} · {labels.reduce((n,l)=>n+l.quantity,0)} етикета. По един за всяка бройка. Празните данни са отбелязани с „—“; проверете информацията преди печат.</DialogDescription></DialogHeader><div className="grid gap-4 sm:grid-cols-2">{labels.map((label,i)=><div key={`${label.sku}-${i}`}><p className="text-sm text-muted-foreground mb-2">{label.sku} · {label.quantity} бр.</p><div className="border rounded-md p-3 text-xs leading-tight whitespace-pre-wrap break-words" dangerouslySetInnerHTML={{__html:labelHtml(label)}}/></div>)}</div><div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setLabelOpen(false)}>Затвори етикетите</Button><Button disabled={!labels.length} onClick={()=>{if(!printProductLabels(labels))toast.error('Разрешете изскачащите прозорци за печат.');}}><Printer/>Отпечатай етикетите</Button></div></DialogContent></Dialog><Dialog open={selected!==null} onOpenChange={open=>{if(!open)setSelected(null);}}><DialogContent className="max-w-xl max-h-[90dvh] overflow-y-auto">{selected&&<><DialogHeader><DialogTitle>Поръчка {selected.id}</DialogTitle><DialogDescription>Примерна поръчка</DialogDescription></DialogHeader><OrderStatus status={displayStatus(view,selected.status)}/><dl className="delivery-details">{[['Клиент',selected.customer],['Инфлуенсър / Търговец',selected.influencer?`${selected.influencer} · ${sellerType(selected.influencer)}`:'—'],['Телефон',selected.phone],['Населено място',selected.city],['Куриер',selected.courier],['Адрес / офис',selected.address],['Метод на плащане',selected.payment],['Създадена на',date(selected.created)],['Обработена от',selected.processed?`${dateTime(selected.processed)} · ${selected.processedBy||ADMIN}`:'—']].filter(([label])=>admin||(label!=='Инфлуенсър / Търговец'&&label!=='Обработена от')).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><div className="delivery-detail-product"><img src={perfume} alt="Примерен парфюм"/><div><strong>{selected.items.map(i=>i.name).join(', ')}</strong><p>{itemCount(selected)} бр.</p></div><strong className="ml-auto">{money(total(selected)-selected.shipping)}</strong></div><dl className="delivery-details"><div><dt>Доставка</dt><dd>{money(selected.shipping)}</dd></div><div><dt>Общо с ДДС</dt><dd>{money(total(selected))}</dd></div></dl><div className="flex gap-2 justify-end"><Button variant="outline" onClick={()=>downloadOrderBlankPdf(selected)}><FileText/>Бланка (PDF)</Button><Button variant="outline" onClick={()=>setSelected(null)}>Затвори</Button><Button disabled><Pencil/>Редактирай</Button></div></>}</DialogContent></Dialog></WorkspaceShell>;
}