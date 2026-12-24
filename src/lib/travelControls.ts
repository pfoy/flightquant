import {compare,labels,selection,type Holiday} from './travelWindows';

export function initTravelWindows(doc:Document,win:Window) {
  const root=doc.getElementById('travel-windows');
  if(!root) return;
  const holidays:Holiday[]=JSON.parse(root.dataset.holidays!);
  const holiday=doc.querySelector<HTMLSelectElement>('#travel-holiday')!;
  const from=doc.querySelector<HTMLSelectElement>('#travel-start')!;
  const through=doc.querySelector<HTMLSelectElement>('#travel-end')!;
  const notice=doc.getElementById('travel-notice')!;
  const link=doc.querySelector<HTMLAnchorElement>('#travel-link')!;
  const options=(select:HTMLSelectElement,names:string[],first:number,chosen:number)=>{
    select.replaceChildren(...names.slice(first).map((text,i)=>{
      const option=doc.createElement('option');
      option.textContent=text;
      option.value=String(first+i);
      return option;
    }));
    select.value=String(chosen);
  };
  function render(h:Holiday,start:number,end:number,write:boolean) {
    const view=compare(h,start,end-start+1);
    const names=labels(h);
    holiday.value=h.id;
    options(from,names,0,start);
    options(through,names,start,end);
    doc.getElementById('travel-title')!.textContent=view.title;
    for(const row of view.rows){
      const target=doc.querySelector('[data-period="'+row.year+'"]')!;
      for(const field of ['range','screenings','coverage','benchmark','delta','peak'] as const)
        target.querySelector('[data-field="'+field+'"]')!.textContent=row[field];
      doc.querySelector('[data-ledger="'+row.year+'"]')!.replaceChildren(...row.span.map(d=>{
        const item=doc.createElement('li');
        item.textContent=d.date+' · '+(d.count?.toLocaleString('en-US') ?? d.status);
        return item;
      }));
    }
    const url=new URL(win.location.href);
    url.search='';
    url.searchParams.set('travel',view.key);
    url.hash='travel-windows';
    link.href=url.href;
    if(write){
      notice.textContent='';
      try {win.history.replaceState(win.history.state,'',url.href);}
      catch {notice.textContent='Use the link above to share this selection.';}
    }
  }
  function restore(){
    const raw=new URL(win.location.href).searchParams.getAll('travel');
    const chosen=selection(holidays,raw.length>1?'':raw[0]??null);
    render(chosen.holiday,chosen.start,chosen.start+chosen.length-1,false);
    notice.textContent=chosen.invalid?'That selection is unavailable. Showing Thanksgiving weekend.':'';
  }
  const current=()=>holidays.find(h=>h.id===holiday.value)!;
  holiday.onchange=()=>render(current(),0,current().years[0].days.length-1,true);
  from.onchange=through.onchange=()=>render(current(),+from.value,Math.max(+from.value,+through.value),true);
  win.addEventListener('popstate',restore);
  restore();
  doc.getElementById('window-controls')!.hidden=false;
}
