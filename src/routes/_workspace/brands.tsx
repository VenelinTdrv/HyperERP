import { createFileRoute } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { Check, Eye, Info, MoreVertical, Pencil, Plus, Search, ShieldCheck, Tag, Trash2, X } from 'lucide-react';
import { WorkspaceShell } from '@/components/workspace-shell';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/pagination';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { addBrand, deleteBrand, updateBrand, useBrands, type Brand } from '@/lib/brands-store';

export const Route = createFileRoute('/_workspace/brands')({
  head: () => ({ meta: [{ title: 'HyperERP · Марки' }, { name: 'description', content: 'Номенклатура на марки за артикулите в HyperERP.' }, { property: 'og:title', content: 'HyperERP · Марки' }, { property: 'og:description', content: 'Списък с марки, добавяне, преглед, редакция и изтриване.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: Brands,
});

type Form = { name: string; origin: string; distributor: string; distributorAddress: string };
const blank: Form = { name: '', origin: '', distributor: '', distributorAddress: '' };

export function Brands() {
  const rows = useBrands();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [editor, setEditor] = useState(false);
  const [editing, setEditing] = useState<Brand | null>(null);
  const [form, setForm] = useState<Form>(blank);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string | undefined>>>({});
  const [selected, setSelected] = useState<Brand | null>(null);
  const [deleting, setDeleting] = useState<Brand | null>(null);
  const [announcement, setAnnouncement] = useState('');

  const q = query.trim().toLocaleLowerCase('bg-BG');
  const filtered = rows.filter(r => !q || r.name.toLocaleLowerCase('bg-BG').includes(q) || r.origin.toLocaleLowerCase('bg-BG').includes(q));
  const pages = Math.max(1, Math.ceil(filtered.length / (pageSize || filtered.length || 1)));
  const cur = Math.min(page, pages);
  const shown = filtered.slice((cur - 1) * (pageSize || filtered.length), (cur - 1) * (pageSize || filtered.length) + pageSize || filtered.length);

  const open = (item: Brand | null) => {
    setSelected(null);
    setEditing(item);
    setErrors({});
    setForm(item ? { name: item.name, origin: item.origin, distributor: item.distributor, distributorAddress: item.distributorAddress } : { ...blank });
    setEditor(true);
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    const name = form.name.trim();
    const nextErrors: Partial<Record<keyof Form, string>> = {};
    if (!name) nextErrors.name = 'Въведете име на марката.';
    else if (rows.some(r => r.id !== editing?.id && r.name.toLocaleLowerCase('bg-BG') === name.toLocaleLowerCase('bg-BG'))) {
      nextErrors.name = 'Марка с това име вече съществува.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      document.getElementById('brand-name')?.focus();
      return;
    }
    if (editing) {
      updateBrand(editing.id, { name, origin: form.origin, distributor: form.distributor, distributorAddress: form.distributorAddress });
      setAnnouncement(`${name} · Промените са приложени само в демонстрацията.`);
    } else {
      addBrand({ name, origin: form.origin, distributor: form.distributor, distributorAddress: form.distributorAddress });
      setPage(1);
      setAnnouncement(`${name} · Марката е добавена само в демонстрацията.`);
    }
    setEditor(false);
  };

  const remove = () => {
    if (!deleting) return;
    deleteBrand(deleting.id);
    setAnnouncement(`${deleting.name} · Марката е изтрита само в демонстрацията.`);
    setDeleting(null);
  };

  return <WorkspaceShell active="Марки"><div className="page-content deliveries-content orders-content">
    <div className="page-heading">
      <div><h1>Марки<TooltipProvider><Tooltip><TooltipTrigger asChild><button type="button" className="orders-info" aria-label="Какво показва списъкът"><Info /></button></TooltipTrigger><TooltipContent className="max-w-60 text-center">Номенклатура на марките. Добавените марки са достъпни при създаване на нов артикул.</TooltipContent></Tooltip></TooltipProvider></h1></div>
      <Button className="delivery-add" onClick={() => open(null)}><Plus />Добави марка</Button>
    </div>
    <div className="suppliers-filters transfers-filters">
      <div className="search-box"><Search /><input className="search-input" aria-label="Търсене на марка" placeholder="Име на марка или държава…" value={query} onChange={e => { setQuery(e.target.value); setPage(1); }} /></div>
      <Button variant="outline" disabled={!query} onClick={() => { setQuery(''); setPage(1); }}><X />Изчисти</Button>
    </div>
    {announcement && <div className="delivery-notice" role="status"><Check size={16} /><span>{announcement}</span><Button variant="ghost" size="icon" aria-label="Затвори съобщението" onClick={() => setAnnouncement('')}><X /></Button></div>}
    <section className="delivery-list" aria-label="Списък с марки">
      <div className="delivery-list-heading"><h2>Всички марки <span>{filtered.length}</span></h2></div>
      {shown.length ? <div className="delivery-table-scroll"><table className="delivery-table orders-table">
        <thead><tr><th>ID</th><th>Марка</th><th>Държава / Произход</th><th>Създадена от</th><th>Създадена на</th><th className="delivery-head-center">Действия</th><th className="delivery-head-center">Виж</th></tr></thead>
        <tbody>{shown.map(r => <tr key={r.id}>
          <td><span className="delivery-id">#{r.id}</span></td>
          <td><Button variant="ghost" className="client-name" onClick={() => setSelected(r)}>{r.name}</Button></td>
          <td>{r.origin || '—'}</td>
          <td>{r.createdBy}</td>
          <td>{r.createdAt}</td>
          <td><div className="delivery-row-actions"><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Действия за ${r.name}`} title="Действия за марката"><MoreVertical /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onSelect={() => open(r)}><Pencil />Редактирай</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setDeleting(r)}><Trash2 />Изтрий</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div></td>
          <td><div className="delivery-row-actions"><Button variant="ghost" size="icon" aria-label={`Преглед ${r.name}`} title="Преглед" onClick={() => setSelected(r)}><Eye /></Button></div></td>
        </tr>)}</tbody>
      </table></div> : <div className="delivery-empty"><Tag size={32} /><h3>{rows.length ? 'Няма намерени марки' : 'Все още няма марки'}</h3>{rows.length ? <Button variant="outline" onClick={() => setQuery('')}><X />Изчисти търсенето</Button> : <Button className="mt-4" onClick={() => open(null)}><Plus />Добави марка</Button>}</div>}
      <Pagination total={filtered.length} page={page} pageSize={pageSize} onPage={setPage} onPageSize={setPageSize} id="brands-page-size" />
    </section>
    <div className="demo-caption mt-4"><ShieldCheck size={13} />Примерни марки · без реално записване</div>
  </div>

  <Dialog open={editor} onOpenChange={setEditor}><DialogContent className="max-w-md max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle className="article-dialog-title">{editing ? 'Редактирай марка' : 'Добави марка'}</DialogTitle><DialogDescription>Примерни данни · без реално записване</DialogDescription></DialogHeader>
    <form className="delivery-editor" onSubmit={save} noValidate>
      <div className="field"><label htmlFor="brand-name">Име на марката<span className="required">*</span></label><input id="brand-name" required maxLength={100} placeholder="Напр. Lattafa" value={form.name} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'brand-name-error' : undefined} onChange={e => { setForm(prev => ({ ...prev, name: e.target.value })); setErrors(prev => ({ ...prev, name: undefined })); }} />{errors.name && <p id="brand-name-error" className="text-xs text-destructive" role="alert">{errors.name}</p>}</div>
      <div className="field"><label htmlFor="brand-distributor">Дистрибутор</label><input id="brand-distributor" maxLength={120} placeholder="Име на дистрибутора" value={form.distributor} onChange={e => setForm(prev => ({ ...prev, distributor: e.target.value }))} /></div>
      <div className="field"><label htmlFor="brand-distributor-address">Адрес на дистрибутора</label><textarea id="brand-distributor-address" rows={2} maxLength={250} placeholder="Град, улица и номер" value={form.distributorAddress} onChange={e => setForm(prev => ({ ...prev, distributorAddress: e.target.value }))} /></div>
      <div className="field"><label htmlFor="brand-origin">Държава / Произход</label><input id="brand-origin" maxLength={80} placeholder="Напр. ОАЕ" value={form.origin} onChange={e => setForm(prev => ({ ...prev, origin: e.target.value }))} /></div>
      <div className="flex justify-end gap-2 pt-2"><Button variant="outline" type="button" onClick={() => setEditor(false)}>Отказ</Button><Button type="submit"><Check />Запази</Button></div>
    </form>
  </DialogContent></Dialog>

  <Dialog open={selected !== null} onOpenChange={o => { if (!o) setSelected(null); }}><DialogContent><DialogHeader><DialogTitle className="article-dialog-title">{selected?.name}</DialogTitle><DialogDescription>Марка #{selected?.id} · примерни данни</DialogDescription></DialogHeader>
    {selected && <><dl className="delivery-details"><div><dt>Марка</dt><dd>{selected.name}</dd></div><div><dt>Дистрибутор</dt><dd>{selected.distributor || '—'}</dd></div><div className="col-span-2"><dt>Адрес на дистрибутора</dt><dd className="whitespace-pre-wrap break-words">{selected.distributorAddress || '—'}</dd></div><div><dt>Държава / Произход</dt><dd>{selected.origin || '—'}</dd></div><div><dt>Създадена от</dt><dd>{selected.createdBy}</dd></div><div><dt>Създадена на</dt><dd>{selected.createdAt}</dd></div></dl><div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setSelected(null)}>Затвори</Button><Button onClick={() => open(selected)}><Pencil />Редактирай</Button></div></>}
  </DialogContent></Dialog>

  <Dialog open={deleting !== null} onOpenChange={o => { if (!o) setDeleting(null); }}><DialogContent><DialogHeader><DialogTitle className="article-dialog-title">Изтриване на марка?</DialogTitle><DialogDescription>„{deleting?.name}“ ще бъде премахната само от демонстрационния списък.</DialogDescription></DialogHeader>
    <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setDeleting(null)}>Отказ</Button><Button variant="destructive" onClick={remove}><Trash2 />Изтрий марката</Button></div>
  </DialogContent></Dialog>
  </WorkspaceShell>;
}