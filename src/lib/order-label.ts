import { LABEL_IMPORTER, LABEL_IMPORTER_ADDRESS, type Article } from '@/lib/article-labels';
import type { Order } from '@/lib/orders-store';
export type ProductLabel = { name: string; sku: string; quantity: number; brand: string; manufacturer: string; ingredients: string; usage: string; volume: string };
export function orderLabels(orders: Order[], articles: Pick<Article, 'sku' | 'name' | 'brand' | 'label'>[]): ProductLabel[] {
 return orders.flatMap(order=>order.items.map(item=>{
  const article=articles.find(a=>a.sku===item.sku);
  return { name:article?.name ?? item.name, sku:item.sku, quantity:item.quantity, brand:article?.brand ?? '', manufacturer:article?.label.manufacturer ?? '', ingredients:article?.label.ingredients ?? '', usage:article?.label.usage ?? '', volume:article?.label.volume ?? '' };
 }));
}
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]??c));
export function labelHtml(label: ProductLabel): string {
 return `<article class="product-label"><strong>${esc(label.name)}</strong><div>МАРКА: ${esc(label.brand||'—')}</div><div>Отг. лице: ${esc(label.manufacturer||'—')}</div><div>Вносител: ${esc(LABEL_IMPORTER)}</div><div>Адрес: ${esc(LABEL_IMPORTER_ADDRESS)}</div><div>Състав: ${esc(label.ingredients||'Виж INGREDIENTS на опаковката')}</div><div>Най-добър за употреба преди: виж ED или символа за месеците след отваряне на опаковката.</div>${label.usage?`<div>${esc(label.usage)}</div>`:''}<div>Нетно съдържание: ${esc(label.volume||'виж опаковката')}</div></article>`;
}
export function printProductLabels(labels: ProductLabel[]): boolean {
 const popup=window.open('','_blank');
 if(!popup)return false;
 popup.document.write(`<!doctype html><html lang="bg"><head><meta charset="utf-8"><title>Продуктови етикети · HyperERP</title><style>@page{size:70mm 50mm;margin:0}*{box-sizing:border-box}body{margin:0;color:#000;background:#fff;font-family:Arial,sans-serif}.product-label{width:70mm;height:50mm;padding:2mm;font-size:8pt;line-height:1.15;overflow-wrap:anywhere;break-after:page;overflow:hidden;white-space:pre-wrap}.product-label:last-child{break-after:auto}strong{display:block;font-size:9pt}</style></head><body>${labels.flatMap(l=>Array.from({length:l.quantity},()=>labelHtml(l))).join('')}</body></html>`);
 popup.document.close();
 popup.focus();
 popup.print();
 return true;
}
