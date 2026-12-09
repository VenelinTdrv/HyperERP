import { useSuspenseQuery } from '@tanstack/react-query';
import { erpListsQuery } from '@/lib/erp-query';
import { DataLoadError } from '@/components/data-load-error';
import { orderFromDatabase, saleFromDatabase, categoryPathFromDatabase } from '@/lib/erp-adapters';
import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState, useRef, useSyncExternalStore, type FormEvent, type KeyboardEvent } from 'react';
import { Check, ChevronDown, Eye, FileSpreadsheet, FileText, Folder, FolderInput, Info, MoreVertical, Package, Pencil, Plus, Printer, Search, ShieldCheck, Tag, Upload, User, X } from 'lucide-react';
import { WorkspaceShell } from '@/components/workspace-shell';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/pagination';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import perfume from '@/assets/perfume.jpg';
import { SELLERS } from '@/lib/sellers';
import { useBrands } from '@/lib/brands-store';

export const Route = createFileRoute('/_workspace/articles')({
 head:()=>({meta:[{title:'HyperERP · Артикули'},{name:'description',content:'Каталог на артикули в HyperERP: SKU, категории и наличности.'},{property:'og:title',content:'HyperERP · Артикули'},{property:'og:description',content:'Управление на артикули по SKU и категория в HyperERP.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),
 loader: async ({ context }) => { await context.queryClient.ensureQueryData(erpListsQuery); },
 errorComponent: DataLoadError,
 notFoundComponent: DataLoadError,
 component:Articles,
});
const categories = ['Некатегоризирани','Нови продукти 06.11'] as const;
type LabelInfo = { manufacturer:string; importer:string; origin:string; volume:string; ingredients:string; usage:string };
type Article = { id:number; name:string; brand:string; sku:string; barcode:string; minQuantity:number|null; category:string; label:LabelInfo; stock:number; created:string; createdBy:string; edited:string; editedBy:string };
export type ArticleView = 'admin' | 'influencer';
export const ARTICLE_INFLUENCERS = SELLERS.filter(s => s.type === 'Инфлуенсър').map(s => s.id);
// Demonstration preview only: the catalog is shared, while management and audit details belong to the admin view.
export const ARTICLE_CATEGORIES = categories;
export const articleViewCapabilities = (view: ArticleView) => ({ manage: view === 'admin', audit: view === 'admin', select: view === 'admin' });

let sessionAddedArticles: Article[] = [];
const sessionListeners = new Set<() => void>();
const emitSessionArticles = () => sessionListeners.forEach(listener => listener());
const subscribeSessionArticles = (listener: () => void) => {
 sessionListeners.add(listener);
 return () => { sessionListeners.delete(listener); };
};
const useSessionAddedArticles = () => useSyncExternalStore(subscribeSessionArticles, () => sessionAddedArticles, () => sessionAddedArticles);
export const resetSessionAddedArticles = () => { sessionAddedArticles = []; emitSessionArticles(); };

const LABEL_IMPORTER = 'Георги Желев 2009 ЕАД';
const LABEL_IMPORTER_ADDRESS = 'Ямбол, ул. Индустриална 1, тел. 0893 292 323';
const emptyLabel: LabelInfo = {manufacturer:'',importer:LABEL_IMPORTER,origin:'',volume:'',ingredients:'',usage:''};
const emptyForm = {name:'',brand:'',sku:'',barcode:'',minQuantity:'',category:'',manufacturer:'',importer:LABEL_IMPORTER,origin:'',volume:'',ingredients:'',usage:''};
const date = (value:string) => value ? new Date(value).toLocaleString('bg-BG',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}) : '—';
const esc = (value:string) => value.replace(/[&<>"]/g,character=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[character]??character));
function tableHtml(list:Article[], admin=true){
 const head=['SKU','Име','Категория','Наличност',...(admin?['Създадено от','Създадено на','Редактирано от','Редактирано на']:[])];
 const cells=(row:Article)=>`<td>${esc(row.sku)}</td><td>${esc(row.name)}</td><td>${esc(row.category)}</td><td>${row.stock}</td>${admin?`<td>${esc(row.createdBy||'—')}</td><td>${date(row.created)}</td><td>${esc(row.editedBy||'—')}</td><td>${date(row.edited)}</td>`:''}`;
 return `<table border="1" cellpadding="4" style="border-collapse:collapse;font-family:sans-serif;font-size:11px"><thead><tr>${head.map(title=>`<th>${title}</th>`).join('')}</tr></thead><tbody>${list.map(row=>`<tr>${cells(row)}</tr>`).join('')}</tbody></table>`;
}

export function Articles() {
 const { data } = useSuspenseQuery(erpListsQuery);
 const addedRows = useSessionAddedArticles();
 const storedBrands = useBrands();
 const baseRows: Article[] = data.articles.map((r, i) => ({ id:i+1,name:r.name,brand:'',sku:r.sku,barcode:'',minQuantity:null,category:categoryPathFromDatabase(data.categories,r.category_id),label:emptyLabel,stock:r.stock,created:r.created_at,createdBy:r.created_by,edited:r.edited_at ?? '',editedBy:r.edited_by }));
 const rows: Article[] = [...addedRows, ...baseRows.filter(row=>!addedRows.some(added=>added.id===row.id))];
 const [view,setView] = useState<ArticleView>('admin');
 const [asInfluencer,setAsInfluencer] = useState(ARTICLE_INFLUENCERS[0] ?? '');
 const { manage, audit, select } = articleViewCapabilities(view);
 const switchView = (next:ArticleView) => { setView(next); setSelection([]); setEditor(false); setPage(1); };
 
 const [name,setName] = useState('');
 const [sku,setSku] = useState('');
 const [category,setCategory] = useState('');
 const [selection,setSelection] = useState<number[]>([]);
 const [page,setPage] = useState(1);
 const [pageSize,setPageSize] = useState(25);
 const [editor,setEditor] = useState(false);
 const [editing,setEditing] = useState<number|null>(null);
 const [selected,setSelected] = useState<Article|null>(null);
 const [form,setForm] = useState(emptyForm);
 const [errors,setErrors] = useState<Partial<Record<keyof typeof emptyForm,string|undefined>>>({});
 const [editorSection,setEditorSection] = useState<'main'|'label'>('main');
 const [brandOpen,setBrandOpen] = useState(false);
 const [brandActive,setBrandActive] = useState(-1);
 const brandBoxRef = useRef<HTMLDivElement>(null);
 const [manufacturerOpen,setManufacturerOpen] = useState(false);
 const [manufacturerActive,setManufacturerActive] = useState(-1);
 const manufacturerBoxRef = useRef<HTMLDivElement>(null);
 const [bulkOpen,setBulkOpen] = useState(false);
 const [bulkCategory,setBulkCategory] = useState('');
 const [announcement,setAnnouncement] = useState('');
 useEffect(()=>{
  if (!brandOpen) return;
  const onPointerDown = (event:MouseEvent)=>{if(!brandBoxRef.current?.contains(event.target as Node))setBrandOpen(false);};
  document.addEventListener('mousedown',onPointerDown);
  return ()=>document.removeEventListener('mousedown',onPointerDown);
 },[brandOpen]);
 const brandOptions = Array.from(new Set([...storedBrands.map(b=>b.name),...rows.map(r=>r.brand).filter(Boolean)])).sort((a,b)=>a.localeCompare(b,'bg-BG'));
 const brandSuggestions = brandOptions.filter(b=>!form.brand.trim()||b.toLocaleLowerCase('bg-BG').includes(form.brand.trim().toLocaleLowerCase('bg-BG')));
 const chooseBrand = (value:string)=>{setForm(prev=>({...prev,brand:value}));setErrors(prev=>({...prev,brand:undefined}));setBrandOpen(false);setBrandActive(-1);};
 const onBrandKeyDown = (event:KeyboardEvent<HTMLInputElement>)=>{
  if (event.key==='ArrowDown'){event.preventDefault();setBrandOpen(true);setBrandActive(i=>brandSuggestions.length?(i+1)%brandSuggestions.length:-1);}
  else if (event.key==='ArrowUp'){event.preventDefault();setBrandOpen(true);setBrandActive(i=>brandSuggestions.length?(i<=0?brandSuggestions.length-1:i-1):-1);}
  else if (event.key==='Enter'&&brandOpen&&brandActive>=0&&brandSuggestions[brandActive]){event.preventDefault();chooseBrand(brandSuggestions[brandActive]);}
  else if (event.key==='Escape'&&brandOpen){event.preventDefault();setBrandOpen(false);setBrandActive(-1);}
 };
 useEffect(()=>{
  if (!manufacturerOpen) return;
  const onPointerDown = (event:MouseEvent)=>{if(!manufacturerBoxRef.current?.contains(event.target as Node))setManufacturerOpen(false);};
  document.addEventListener('mousedown',onPointerDown);
  return ()=>document.removeEventListener('mousedown',onPointerDown);
 },[manufacturerOpen]);
 const manufacturerOptions = Array.from(new Set(rows.map(r=>r.label.manufacturer).filter(Boolean))).sort((a,b)=>a.localeCompare(b,'bg-BG'));
 const manufacturerSuggestions = manufacturerOptions.filter(b=>!form.manufacturer.trim()||b.toLocaleLowerCase('bg-BG').includes(form.manufacturer.trim().toLocaleLowerCase('bg-BG')));
 const chooseManufacturer = (value:string)=>{setForm(prev=>({...prev,manufacturer:value}));setErrors(prev=>({...prev,manufacturer:undefined}));setManufacturerOpen(false);setManufacturerActive(-1);};
 const onManufacturerKeyDown = (event:KeyboardEvent<HTMLInputElement>)=>{
  if (event.key==='ArrowDown'){event.preventDefault();setManufacturerOpen(true);setManufacturerActive(i=>manufacturerSuggestions.length?(i+1)%manufacturerSuggestions.length:-1);}
  else if (event.key==='ArrowUp'){event.preventDefault();setManufacturerOpen(true);setManufacturerActive(i=>manufacturerSuggestions.length?(i<=0?manufacturerSuggestions.length-1:i-1):-1);}
  else if (event.key==='Enter'&&manufacturerOpen&&manufacturerActive>=0&&manufacturerSuggestions[manufacturerActive]){event.preventDefault();chooseManufacturer(manufacturerSuggestions[manufacturerActive]);}
  else if (event.key==='Escape'&&manufacturerOpen){event.preventDefault();setManufacturerOpen(false);setManufacturerActive(-1);}
 };
 const filtered = rows.filter(row=>row.name.toLowerCase().includes(name.trim().toLowerCase()) && row.sku.toLowerCase().includes(sku.trim().toLowerCase()) && (!category || row.category===category));
 const pages = Math.max(1,Math.ceil(filtered.length/(pageSize||filtered.length||1)));
 const current = Math.min(page,pages);
 const visible = filtered.slice((current-1)*(pageSize||filtered.length),(current-1)*(pageSize||filtered.length)+pageSize||filtered.length);
 const exportXls = ()=>{const html=`<html><head><meta charset="utf-8"></head><body>${tableHtml(filtered,manage)}</body></html>`;const blob=new Blob(['\ufeff'+html],{type:'application/vnd.ms-excel'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='artikuli.xls';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);};
 const exportPdf = ()=>{const w=window.open('','_blank');if(!w)return;w.document.write(`<html><head><meta charset="utf-8"><title>Артикули</title><style>@page{size:A4 landscape;margin:12mm}</style></head><body><h2 style="font-family:sans-serif">Артикули</h2>${tableHtml(filtered,manage)}<script>window.onload=()=>window.print()<\/script></body></html>`);w.document.close();};
 const fileInput = useRef<HTMLInputElement|null>(null);
 const importFile = async (_file:File)=>{};
 const exportPrint = exportPdf;
 const allSelected = visible.length>0&&visible.every(row=>selection.includes(row.id));
 const someSelected = visible.some(row=>selection.includes(row.id));
 const clear = ()=>{setName('');setSku('');setCategory('');setPage(1);setSelection([]);};
 const chooseCategory = (value:string)=>{setCategory(value);setPage(1);setSelection([]);};
 const startNew = ()=>{setForm({...emptyForm,category:categories.some(c=>c===category)?category:''});setEditing(null);setErrors({});setEditorSection('main');setManufacturerOpen(false);setManufacturerActive(-1);setBrandOpen(false);setBrandActive(-1);setEditor(true);};
 const startEdit = (row:Article)=>{setSelected(null);setForm({name:row.name,brand:row.brand,sku:row.sku,barcode:row.barcode,minQuantity:row.minQuantity!==null?String(row.minQuantity):'',category:row.category,...row.label});setEditing(row.id);setErrors({});setEditorSection('main');setManufacturerOpen(false);setManufacturerActive(-1);setBrandOpen(false);setBrandActive(-1);setEditor(true);};
 const save = (event:FormEvent)=>{
  event.preventDefault();
  const trimmedName = form.name.trim();
  const trimmedBrand = form.brand.trim();
  const trimmedSku = form.sku.trim();
  const trimmedBarcode = form.barcode.trim();
  const trimmedMinQty = form.minQuantity.trim();
  const nextErrors: Partial<Record<keyof typeof emptyForm, string>> = {};
  if (!trimmedName) nextErrors.name = 'Въведете име на артикула.';
  if (!trimmedSku) nextErrors.sku = 'Въведете SKU на артикула.';
  else if (rows.some(row => row.id !== editing && row.sku.trim().toLowerCase() === trimmedSku.toLowerCase())) {
   nextErrors.sku = 'Артикул с този SKU вече съществува.';
  }
  let parsedMinQty: number | null = null;
  if (trimmedMinQty !== '') {
   if (!/^\d+$/.test(trimmedMinQty)) nextErrors.minQuantity = 'Въведете цяло число, по-голямо или равно на 0.';
   else parsedMinQty = Number(trimmedMinQty);
  }
  if (!form.category) nextErrors.category = 'Изберете категория.';
  if (Object.keys(nextErrors).length > 0) {
   setErrors(nextErrors);
   setEditorSection('main');
   return;
  }
  const previous = editing!==null?rows.find(row=>row.id===editing):undefined;
  const now = new Date().toISOString();
  const nextId = rows.reduce((max, row) => Math.max(max, row.id), 0) + 1;
  const created: Article = {
   id: previous?.id ?? nextId,
   name: trimmedName,
   brand: trimmedBrand,
   sku: trimmedSku,
   barcode: trimmedBarcode,
   minQuantity: parsedMinQty,
   category: form.category,
   label: {
    manufacturer: form.manufacturer.trim(),
    importer: LABEL_IMPORTER,
    origin: form.origin.trim(),
    volume: form.volume.trim(),
    ingredients: form.ingredients.trim(),
    usage: form.usage.trim(),
   },
   stock: previous?.stock ?? 0,
   created: previous?.created ?? now,
   createdBy: previous?.createdBy ?? 'Венелин Тодоров',
   edited: previous?now:'',
   editedBy: previous?'Венелин Тодоров':'',
  };
  sessionAddedArticles = [created, ...sessionAddedArticles.filter(row=>row.id!==created.id)];
  emitSessionArticles();
  if (category && category !== created.category) setCategory(created.category);
  setEditor(false);
  setForm(emptyForm);
  setErrors({});
  setPage(1);
  setAnnouncement(`Артикул „${created.name}“ (${created.sku}) е ${previous?'редактиран':'добавен'} (демонстрационни данни).`);
 };
 const categoryButton = (label:string,value:string,child=false)=><Button key={value} variant="ghost" className={`category-item ${child?'category-child':''}`} aria-pressed={category===value} onClick={()=>chooseCategory(value)}>{!child&&<Folder size={14}/>}<span>{label}</span><span>{rows.filter(row=>!value||row.category===value).length}</span></Button>;
  return <WorkspaceShell active="Артикули"><div className="page-content deliveries-content orders-content">
  <div className="page-heading articles-heading"><div><h1>Артикули<TooltipProvider><Tooltip><TooltipTrigger asChild><button type="button" className="orders-info" aria-label="Какво показва списъкът"><Info/></button></TooltipTrigger><TooltipContent className="max-w-60 text-center">Каталог на артикули по SKU и категории. С „Админ / Инфлуенсър“ можеш да прегледаш екрана с правата на съответната роля.</TooltipContent></Tooltip></TooltipProvider></h1></div><div className="articles-actions"><Button variant="outline" size="icon" aria-label="Печат" title="Печат" onClick={exportPrint}><Printer/></Button><Button variant="outline" size="icon" aria-label="Експорт в PDF" title="Експорт в PDF" onClick={exportPdf}><FileText className="text-destructive"/></Button><Button variant="outline" size="icon" aria-label="Експорт в XLS" title="Експорт в XLS" onClick={exportXls}><FileSpreadsheet className="text-primary"/></Button>{manage&&<><Button variant="outline" size="icon" aria-label="Импорт от файл" title="Импорт от файл" disabled><Upload/></Button><input ref={fileInput} type="file" accept=".csv,.txt,text/csv,text/plain" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={e=>{const file=e.target.files?.[0];if(file)importFile(file);e.target.value='';}}/><Button variant="outline" disabled onClick={()=>{setBulkCategory('');setBulkOpen(true);}}><FolderInput/>Смени категорията</Button><Button onClick={startNew}><Plus/>Добави артикул</Button></>}</div></div>
  <div className="articles-filters"><div className="articles-role-filter"><div className="segmented" role="group" aria-label="Преглед на екрана"><Button type="button" variant="ghost" className="segment" aria-pressed={manage} title="Админ · управление и пълна информация" onClick={()=>switchView('admin')}><ShieldCheck size={13}/>Админ</Button><Button type="button" variant="ghost" className="segment" aria-pressed={!manage} title="Инфлуенсър · каталог само за преглед" onClick={()=>switchView('influencer')}><User size={13}/>Инфлуенсър</Button></div>{!manage&&<div className="field"><label htmlFor="articles-as" className="sr-only">Преглед като инфлуенсър</label><select id="articles-as" aria-label="Преглед като инфлуенсър" title="Преглед като инфлуенсър" value={asInfluencer} onChange={e=>{setAsInfluencer(e.target.value);setPage(1);}}>{ARTICLE_INFLUENCERS.map(id=><option key={id} value={id}>{id}</option>)}</select></div>}</div><div className="search-box"><Search/><input aria-label="Търси по име" className="search-input" placeholder="Търсене по име…" value={name} onChange={e=>{setName(e.target.value);setPage(1);setSelection([]);}}/></div><div className="field"><label className="sr-only" htmlFor="article-sku-search">Търси по SKU</label><input id="article-sku-search" placeholder="SKU" value={sku} onChange={e=>{setSku(e.target.value);setPage(1);setSelection([]);}}/></div><Button variant="outline" size="icon" aria-label="Изчисти филтрите" title="Изчисти филтрите" disabled={!name&&!sku&&!category} onClick={clear}><X/></Button></div>
  {!manage&&<div className="delivery-filter-state article-view-state" role="status"><span>Преглед като инфлуенсър · {asInfluencer} · каталогът е само за четене</span></div>}
  {announcement&&<div className="delivery-notice" role="status"><Check size={16}/><span>{announcement}</span><Button variant="ghost" size="icon" aria-label="Затвори съобщението" onClick={()=>setAnnouncement('')}><X/></Button></div>}
  <div className="articles-layout"><aside className="article-categories" aria-label="Категории артикули"><h2>Категории</h2><nav>{categoryButton('Всички категории','')}{categoryButton('Некатегоризирани','Некатегоризирани')}{categoryButton('Нови продукти 06.11','Нови продукти 06.11')}</nav></aside>
   <section className="delivery-list" aria-label="Списък с артикули"><div className="delivery-list-heading"><h2>{category?category.split(' › ').at(-1):'Всички артикули'} <span>{filtered.length}</span></h2><span className="text-xs text-muted-foreground">{filtered.reduce((sum,row)=>sum+row.stock,0)} бр. налични</span></div>
   {select&&selection.length>0&&<div className="article-selection"><span>{selection.length} избрани артикула</span><Button variant="ghost" size="sm" onClick={()=>setSelection([])}><X/>Изчисти избора</Button></div>}
   <div className="delivery-table-scroll"><table className="delivery-table article-table orders-table"><thead><tr>{select&&<th className="article-select-cell"><Checkbox aria-label="Избери всички на страницата" checked={allSelected?true:someSelected?'indeterminate':false} onCheckedChange={checked=>setSelection(prev=>checked?[...new Set([...prev,...visible.map(row=>row.id)])]:prev.filter(id=>!visible.some(row=>row.id===id)))}/></th>}<th>SKU</th><th>Име</th><th>Категория</th><th>Наличност</th>{audit&&<><th>Създадено от</th><th>Създадено на</th><th>Редактирано от</th><th>Редактирано на</th></>}{manage&&<th className="delivery-head-center">Действия</th>}<th className="delivery-head-center">Виж</th></tr></thead><tbody>{visible.map(row=><tr key={row.id} data-selected={select&&selection.includes(row.id)}>{select&&<td className="article-select-cell"><Checkbox aria-label={`Избери ${row.sku}`} checked={selection.includes(row.id)} onCheckedChange={checked=>setSelection(prev=>checked?[...prev,row.id]:prev.filter(id=>id!==row.id))}/></td>}<td><span className="article-sku">{row.sku}</span></td><td><div className="article-name">{row.name.startsWith('Парфюм')?<img src={perfume} alt="Примерен парфюм" loading="lazy"/>:<span className="article-placeholder"><Package size={16}/></span>}<Button variant="link" className="delivery-id" onClick={()=>setSelected(row)}>{row.name}</Button></div></td><td className="category-path">{row.category}</td><td><span className="article-stock">{row.stock} бр.</span></td>{audit&&<><td>{row.createdBy||'—'}</td><td>{date(row.created)}</td><td>{row.editedBy||'—'}</td><td>{date(row.edited)}</td></>}{manage&&<td><div className="delivery-row-actions"><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="text-primary" aria-label={`Действия ${row.sku}`} title="Действия за артикула"><MoreVertical/></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onSelect={()=>startEdit(row)}><Pencil/>Редактирай</DropdownMenuItem><DropdownMenuItem disabled><FolderInput/>Смени категорията</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div></td>}<td className="text-right"><div className="delivery-row-actions"><Button variant="ghost" size="icon" aria-label={`Преглед ${row.sku}`} title="Преглед на артикула" onClick={()=>setSelected(row)}><Eye/></Button></div></td></tr>)}</tbody></table></div>
   {!visible.length&&<div className="delivery-empty"><Package size={32}/><h3>Няма намерени артикули</h3><p>Няма резултати за избраните филтри.</p><Button variant="outline" onClick={clear}><X/>Изчисти филтрите</Button></div>}
      <Pagination total={filtered.length} page={page} pageSize={pageSize} onPage={setPage} onPageSize={setPageSize} noun="артикула" id="articles-page-size" />
   </section></div><div className="demo-caption mt-4"><ShieldCheck size={13}/>Примерни артикули и наличности · само преглед</div>
 </div>
  {manage&&<><Dialog open={editor} onOpenChange={open=>{setEditor(open);if(!open){setBrandOpen(false);setBrandActive(-1);setManufacturerOpen(false);setManufacturerActive(-1);}}}><DialogContent className="max-w-lg max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle className="article-dialog-title">{editing!==null?'Редактирай артикул':'Добави артикул'}</DialogTitle><DialogDescription>Примерни данни · без реално записване</DialogDescription></DialogHeader><form className="delivery-editor" onSubmit={save} noValidate><div className="segmented" role="group" aria-label="Секция на артикула"><Button type="button" variant="ghost" className="segment" aria-pressed={editorSection==='main'} onClick={()=>{setManufacturerOpen(false);setEditorSection('main');}}>{editorSection==='main'&&<Check size={13}/>}<Package size={13}/>Основни данни</Button><Button type="button" variant="ghost" className="segment" aria-pressed={editorSection==='label'} onClick={()=>{setBrandOpen(false);setEditorSection('label');}}>{editorSection==='label'&&<Check size={13}/>}<Tag size={13}/>Информация за етикет</Button></div>{editorSection==='main'?<><div className="field"><label htmlFor="article-name">Име<span className="required">*</span></label><input id="article-name" required maxLength={120} placeholder="Име на артикула" value={form.name} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name?'error-name':undefined} onChange={e=>{setForm(prev=>({...prev,name:e.target.value}));setErrors(prev=>({...prev,name:undefined}));}}/>{errors.name&&<p id="error-name" className="text-xs text-destructive" role="alert">{errors.name}</p>}</div><div className="field"><label htmlFor="article-brand">Марка</label><div className="reports-combobox" ref={brandBoxRef}><div className="search-box"><Search/><input id="article-brand" role="combobox" maxLength={100} autoComplete="off" placeholder="Търсене или избор на марка..." value={form.brand} aria-expanded={brandOpen} aria-haspopup="listbox" aria-controls="article-brand-list" aria-autocomplete="list" aria-activedescendant={brandOpen&&brandActive>=0?`article-brand-opt-${brandActive}`:undefined} onFocus={()=>setBrandOpen(true)} onChange={e=>{setForm(prev=>({...prev,brand:e.target.value}));setBrandActive(-1);setBrandOpen(true);}} onKeyDown={onBrandKeyDown}/><Button type="button" variant="ghost" size="icon" className="reports-combobox-caret" aria-label={brandOpen?'Затвори списъка с марки':'Отвори списъка с марки'} onClick={()=>{setBrandOpen(v=>!v);setBrandActive(-1);}}><ChevronDown/></Button></div>{brandOpen&&<div className="reports-combobox-panel" id="article-brand-list" role="listbox" aria-label="Марки">{brandSuggestions.map((b,index)=><Button key={b} type="button" variant="ghost" role="option" id={`article-brand-opt-${index}`} aria-selected={form.brand===b} className={`reports-combobox-option h-auto whitespace-normal ${brandActive===index?'is-active':''}`} onClick={()=>chooseBrand(b)}><span>{b}</span></Button>)}{!brandSuggestions.length&&<p className="reports-combobox-empty">Няма съвпадение — ще се запише въведената марка.</p>}</div>}</div></div>{([{key:'sku',label:'SKU',placeholder:'Напр. PRF-004',max:64,required:true},{key:'barcode',label:'Баркод',placeholder:'Напр. 3800123456789',max:64,required:false}] as const).map(field=><div className="field" key={field.key}><label htmlFor={`article-${field.key}`}>{field.label}{field.required&&<span className="required">*</span>}</label><input id={`article-${field.key}`} required={field.required} maxLength={field.max} placeholder={field.placeholder} value={form[field.key]} aria-invalid={Boolean(errors[field.key])} aria-describedby={errors[field.key]?`error-${field.key}`:undefined} onChange={e=>{setForm(prev=>({...prev,[field.key]:e.target.value}));setErrors(prev=>({...prev,[field.key]:undefined}));}}/>{errors[field.key]&&<p id={`error-${field.key}`} className="text-xs text-destructive" role="alert">{errors[field.key]}</p>}</div>)}<div className="field"><label htmlFor="article-minQuantity">Минимално количество</label><input id="article-minQuantity" type="number" min={0} step={1} inputMode="numeric" placeholder="Напр. 10" value={form.minQuantity} aria-invalid={Boolean(errors.minQuantity)} aria-describedby={errors.minQuantity?'error-minQuantity':undefined} onChange={e=>{setForm(prev=>({...prev,minQuantity:e.target.value}));setErrors(prev=>({...prev,minQuantity:undefined}));}}/>{errors.minQuantity&&<p id="error-minQuantity" className="text-xs text-destructive" role="alert">{errors.minQuantity}</p>}</div><div className="field"><label htmlFor="article-category">Категория<span className="required">*</span></label><select id="article-category" required value={form.category} aria-invalid={Boolean(errors.category)} aria-describedby={errors.category?'error-category':undefined} onChange={e=>{setForm(prev=>({...prev,category:e.target.value}));setErrors(prev=>({...prev,category:undefined}));}}><option value="">Изберете категория</option>{categories.map(c=><option key={c}>{c}</option>)}</select>{errors.category&&<p id="error-category" className="text-xs text-destructive" role="alert">{errors.category}</p>}</div></>:<><div className="delivery-editor-grid"><div className="field"><label htmlFor="article-manufacturer">Производител</label><div className="reports-combobox" ref={manufacturerBoxRef}><div className="search-box"><Search/><input id="article-manufacturer" role="combobox" maxLength={120} autoComplete="off" placeholder="Търсене или избор на производител..." value={form.manufacturer} aria-expanded={manufacturerOpen} aria-haspopup="listbox" aria-controls="article-manufacturer-list" aria-autocomplete="list" aria-activedescendant={manufacturerOpen&&manufacturerActive>=0?`article-manufacturer-opt-${manufacturerActive}`:undefined} onFocus={()=>setManufacturerOpen(true)} onChange={e=>{setForm(prev=>({...prev,manufacturer:e.target.value}));setManufacturerActive(-1);setManufacturerOpen(true);}} onKeyDown={onManufacturerKeyDown}/><Button type="button" variant="ghost" size="icon" className="reports-combobox-caret" aria-label={manufacturerOpen?'Затвори списъка с производители':'Отвори списъка с производители'} onClick={()=>{setManufacturerOpen(v=>!v);setManufacturerActive(-1);}}><ChevronDown/></Button></div>{manufacturerOpen&&<div className="reports-combobox-panel" id="article-manufacturer-list" role="listbox" aria-label="Производители">{manufacturerSuggestions.map((b,index)=><Button key={b} type="button" variant="ghost" role="option" id={`article-manufacturer-opt-${index}`} aria-selected={form.manufacturer===b} className={`reports-combobox-option h-auto whitespace-normal ${manufacturerActive===index?'is-active':''}`} onClick={()=>chooseManufacturer(b)}><span>{b}</span></Button>)}{!manufacturerSuggestions.length&&<p className="reports-combobox-empty">Няма съвпадение — ще се запише въведеният производител.</p>}</div>}</div></div><div className="field"><label htmlFor="article-importer">Вносител / Дистрибутор</label><input id="article-importer" readOnly value={LABEL_IMPORTER}/></div></div><div className="field"><label htmlFor="article-importer-address">Адрес на вносителя</label><textarea id="article-importer-address" readOnly rows={2} value={LABEL_IMPORTER_ADDRESS}/></div><div className="delivery-editor-grid"><div className="field"><label htmlFor="article-origin">Страна на произход</label><input id="article-origin" maxLength={80} placeholder="Напр. ОАЕ" value={form.origin} onChange={e=>setForm(prev=>({...prev,origin:e.target.value}))}/></div><div className="field"><label htmlFor="article-volume">Обем / Нетно количество</label><input id="article-volume" maxLength={40} placeholder="Напр. 100 ml" value={form.volume} onChange={e=>setForm(prev=>({...prev,volume:e.target.value}))}/></div></div><div className="field"><label htmlFor="article-ingredients">Състав (INCI)</label><textarea id="article-ingredients" rows={3} maxLength={500} placeholder="Alcohol Denat., Parfum, Aqua..." value={form.ingredients} onChange={e=>setForm(prev=>({...prev,ingredients:e.target.value}))}/></div><div className="field"><label htmlFor="article-usage">Начин на употреба / Предупреждения</label><textarea id="article-usage" rows={2} maxLength={400} placeholder="Само за външна употреба. Пазете от топлина и огън." value={form.usage} onChange={e=>setForm(prev=>({...prev,usage:e.target.value}))}/></div></>}<div className="flex justify-end gap-2 pt-2"><Button variant="outline" type="button" onClick={()=>setEditor(false)}>Отказ</Button><Button type="submit"><Check/>Запази</Button></div></form></DialogContent></Dialog>
 <Dialog open={bulkOpen} onOpenChange={setBulkOpen}><DialogContent><DialogHeader><DialogTitle className="article-dialog-title">Смени категорията</DialogTitle><DialogDescription>{selection.length} избрани артикула · промяна само в демонстрацията</DialogDescription></DialogHeader><div className="field"><label htmlFor="bulk-category">Нова категория</label><select id="bulk-category" value={bulkCategory} onChange={e=>setBulkCategory(e.target.value)}><option value="">Изберете категория</option>{categories.map(c=><option key={c}>{c}</option>)}</select></div><div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setBulkOpen(false)}>Отказ</Button><Button disabled><Check/>Приложи</Button></div></DialogContent></Dialog></>}
 <Dialog open={selected!==null} onOpenChange={open=>{if(!open)setSelected(null);}}><DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle className="article-dialog-title">{selected?.name}</DialogTitle><DialogDescription>Артикул {selected?.sku} · примерни данни</DialogDescription></DialogHeader>{selected&&<><dl className="delivery-details"><div><dt>Марка</dt><dd>{selected.brand||'—'}</dd></div><div><dt>SKU</dt><dd>{selected.sku}</dd></div><div><dt>Баркод</dt><dd>{selected.barcode||'—'}</dd></div><div><dt>Минимално количество</dt><dd>{selected.minQuantity!==null?`${selected.minQuantity} бр.`:'—'}</dd></div><div><dt>Категория</dt><dd>{selected.category}</dd></div><div><dt>Наличност</dt><dd>{selected.stock} бр.</dd></div>{(selected.label.manufacturer||selected.label.importer||selected.label.origin||selected.label.volume||selected.label.ingredients||selected.label.usage)&&<><div><dt>Производител</dt><dd>{selected.label.manufacturer||'—'}</dd></div><div><dt>Вносител / Дистрибутор</dt><dd>{LABEL_IMPORTER}</dd></div><div className="col-span-2"><dt>Адрес на вносителя</dt><dd>{LABEL_IMPORTER_ADDRESS}</dd></div><div><dt>Страна на произход</dt><dd>{selected.label.origin||'—'}</dd></div><div><dt>Обем / Нетно количество</dt><dd>{selected.label.volume||'—'}</dd></div>{selected.label.ingredients&&<div className="col-span-2"><dt>Състав (INCI)</dt><dd>{selected.label.ingredients}</dd></div>}{selected.label.usage&&<div className="col-span-2"><dt>Начин на употреба / Предупреждения</dt><dd>{selected.label.usage}</dd></div>}</>}{audit&&<><div><dt>Създадено от</dt><dd>{selected.createdBy}</dd></div><div><dt>Създадено на</dt><dd>{date(selected.created)}</dd></div><div><dt>Редактирано от</dt><dd>{selected.editedBy||'—'}</dd></div><div><dt>Редактирано на</dt><dd>{date(selected.edited)}</dd></div></>}</dl><div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setSelected(null)}>Затвори</Button>{manage&&<Button onClick={()=>startEdit(selected)}><Pencil/>Редактирай</Button>}</div></>}</DialogContent></Dialog>
 </WorkspaceShell>;
}