import { useSyncExternalStore } from 'react';
export type LabelInfo = { manufacturer:string; importer:string; origin:string; volume:string; ingredients:string; usage:string };
export type Article = { id:number; name:string; brand:string; sku:string; barcode:string; minQuantity:number|null; category:string; label:LabelInfo; stock:number; created:string; createdBy:string; edited:string; editedBy:string };
let sessionAddedArticles: Article[] = [];
const sessionListeners = new Set<() => void>();
const emitSessionArticles = () => sessionListeners.forEach(listener => listener());
const subscribeSessionArticles = (listener: () => void) => {
 sessionListeners.add(listener);
 return () => { sessionListeners.delete(listener); };
};
export const useSessionAddedArticles = () => useSyncExternalStore(subscribeSessionArticles, () => sessionAddedArticles, () => sessionAddedArticles);
export const resetSessionAddedArticles = () => { sessionAddedArticles = []; emitSessionArticles(); };

export const LABEL_IMPORTER = 'Георги Желев 2009 ЕАД';
export const LABEL_IMPORTER_ADDRESS = 'Ямбол, ул. Индустриална 1, тел. 0893 292 323';

export const saveSessionArticle = (article: Article) => { sessionAddedArticles = [article, ...sessionAddedArticles.filter(row=>row.id!==article.id)]; emitSessionArticles(); };
