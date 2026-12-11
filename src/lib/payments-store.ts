import { useSyncExternalStore } from 'react';

const CLIENT_META:Record<string,{phone:string;settlement:string;warehouse:string}>={
 'Мария Иванова':{phone:'0888214305',settlement:'Ямбол',warehouse:'Склад Главен'},
 'Иван Георгиев':{phone:'0899630112',settlement:'София',warehouse:'Склад София'},
 'Анна Стоянова':{phone:'0885472918',settlement:'Пловдив',warehouse:'Склад София'},
 'Румяна Дончева':{phone:'0877550241',settlement:'Варна',warehouse:'Склад Варна'},
 'Елена Петрова':{phone:'0898116734',settlement:'Ямбол',warehouse:'Склад Главен'},
 'Десислава Николова':{phone:'0876903552',settlement:'Бургас',warehouse:'Склад Варна'},
 'Петър Димитров':{phone:'0884276118',settlement:'София',warehouse:'Склад София'},
 'Стефан Колев':{phone:'0893641870',settlement:'Ямбол',warehouse:'Склад Главен'},
 'Кирил Атанасов':{phone:'0882308445',settlement:'Пловдив',warehouse:'Склад София'},
 'Ирина Георгиева':{phone:'0887952613',settlement:'Варна',warehouse:'Склад Варна'},
};
const meta=(c:string)=>CLIENT_META[c]??{phone:'',settlement:'',warehouse:''};
const todayISO=()=>new Date().toLocaleDateString('en-CA');
const day=(back:number)=>{const d=new Date();d.setDate(d.getDate()-back);return d.toLocaleDateString('en-CA');};
const ADMIN='Венелин Тодоров';
export type Form={orderId:string;saleId:string;client:string;agent:string;amount:string;method:string;source:string;status:string;date:string;reference:string;note:string};
export type Payment=Form&{id:string;phone:string;settlement:string;warehouse:string;paid:string;edited?:string;editedBy?:string;createdBy?:string};
const p=(n:number,o:string,c:string,a:number,m:string,s:string,st:string,d:string,r:string,agent:string,edited?:string,editedBy?:string):Payment=>({id:`PAY-${String(n).padStart(5,'0')}`,orderId:o,saleId:o.replace('ORD','SAL'),client:c,agent,amount:a.toFixed(2),method:m,source:s,status:st,date:d,reference:r,note:'',...meta(c),paid:(st==='Получено'||st==='Частично')?d:'',edited:edited??(st==='Получено'?`${d}T12:00`:''),editedBy:st==='Получено'?(m==='Наложен платеж'?'Миряна Тенева':'Денис Алексиев'):(editedBy??''),...(m==='Наложен платеж'?{createdBy:'Миряна Тенева'}:m==='Банков път'?{createdBy:'Денис Алексиев'}:{})});
export const initial:Payment[]=[
 p(23,'ORD-0024','Мария Иванова',73.9,'Банков път','Pigeon','Получено',todayISO(),'PG-77166','Виктория Григорова',`${todayISO()}T11:20`),
 p(22,'ORD-0022','Иван Георгиев',88.9,'Наложен платеж','Еконт','Получено',todayISO(),'EC-1048941','Елена Петрова'),
 p(21,'ORD-0019','Анна Стоянова',56.9,'Наложен платеж','Pigeon','Очаквано',todayISO(),'PG-77163','Мария Иванова',`${day(1)}T15:42`,ADMIN),
 p(20,'ORD-0017','Румяна Дончева',112.9,'Банков път','Pigeon','Частично',todayISO(),'PG-77161','Козметик Груп ООД'),
 p(19,'ORD-0024','Мария Иванова',48.9,'Наложен платеж','Еконт','Получено',todayISO(),'EC-1048933','Виктория Григорова'),
 p(18,'ORD-0023','Елена Петрова',118.9,'Банков път','Pigeon','Очаквано',todayISO(),'PG-77160','Козметик Груп ООД'),
 p(17,'ORD-0022','Иван Георгиев',65.5,'Наложен платеж','Еконт','Частично',todayISO(),'EC-1048927','Елена Петрова',`${day(2)}T09:05`,ADMIN),
 p(16,'ORD-0021','Десислава Николова',89.9,'Банков път','Pigeon','Отказано',todayISO(),'PG-77158','Мария Иванова'),
 p(15,'ORD-0020','Петър Димитров',52.9,'Наложен платеж','Pigeon','Върнато',todayISO(),'PG-77153','Виктория Григорова'),
 p(14,'ORD-0019','Анна Стоянова',134.9,'Наложен платеж','Еконт','Получено',day(1),'EC-1048822','Козметик Груп ООД'),
 p(13,'ORD-0018','Стефан Колев',76.9,'Банков път','Pigeon','Очаквано',day(1),'PG-77119','Елена Петрова'),
 p(12,'ORD-0017','Румяна Дончева',99.9,'Наложен платеж','Еконт','Получено',day(2),'EC-1048688','Мария Иванова'),
 p(11,'ORD-0016','Кирил Атанасов',145.9,'Банков път','Pigeon','Частично',day(3),'PG-77066','Козметик Груп ООД'),
 p(10,'ORD-0024','Мария Иванова',102.9,'Наложен платеж','Еконт','Очаквано',todayISO(),'EC-1048820','Виктория Григорова'),
 p(9,'ORD-0023','Елена Петрова',73.9,'Банков път','Pigeon','Получено',day(1),'PG-77120','Мария Иванова'),
 p(8,'ORD-0022','Иван Георгиев',109.9,'Наложен платеж','Еконт','Получено',day(1),'EC-1048711','Козметик Груп ООД'),
 p(7,'ORD-0021','Десислава Николова',53.9,'Банков път','Pigeon','Частично',day(2),'PG-77098','Елена Петрова'),
 p(6,'ORD-0020','Петър Димитров',142.9,'Наложен платеж','Еконт','Отказано',day(2),'EC-1048602','Козметик Груп ООД'),
 p(5,'ORD-0019','Анна Стоянова',39.9,'Наложен платеж','Pigeon','Получено',day(3),'PG-77031','Виктория Григорова'),
 p(4,'ORD-0018','Стефан Колев',62.9,'Наложен платеж','Еконт','Върнато',day(4),'EC-1048455','Мария Иванова'),
 p(3,'ORD-0017','Румяна Дончева',82.9,'Банков път','Pigeon','Получено',day(4),'PG-76980','Елена Петрова'),
 p(2,'ORD-0016','Кирил Атанасов',211.9,'Наложен платеж','Еконт','Очаквано',day(5),'EC-1048301','Козметик Груп ООД'),
 p(1,'ORD-0015','Ирина Георгиева',123.9,'Банков път','Pigeon','Получено',day(6),'PG-76902','Козметик Груп ООД'),
];

let payments = initial;
const listeners = new Set<() => void>();
export function setPayments(update: (rows: Payment[]) => Payment[]): void {
 payments = update(payments);
 listeners.forEach(listener => listener());
}
export function usePayments(): Payment[] {
 return useSyncExternalStore(
  listener => { listeners.add(listener); return () => { listeners.delete(listener); }; },
  () => payments,
  () => initial,
 );
}
export function resetPayments(): void { setPayments(() => initial); }

export function receivedSalePayments(rows: Payment[], orderId: string) {
 const received = rows.filter(row => row.orderId === orderId && (row.status === 'Получено' || row.status === 'Частично'));
 return {
  amount: Math.round(received.reduce((sum, row) => sum + Number(row.amount), 0) * 100) / 100,
  authors: [...new Set(received.map(row => row.createdBy || '—'))].join(', ') || '—',
 };
}
