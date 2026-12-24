import {receiptTotals} from './receiptTotals';

export function initRecord(doc:Document,win:Window) {
  const root=doc.getElementById('trip-record');
  if(!root) return;
  const expenses=doc.getElementById('expenses')!;
  const rows=()=>Array.from(expenses.querySelectorAll<HTMLElement>('[data-expense]'));
  const fields=(row:HTMLElement)=>Array.from(row.querySelectorAll<HTMLInputElement|HTMLSelectElement>('input,select'));
  const copy=(row:HTMLElement,text:string)=>{row.querySelector('[data-copy]')!.textContent=text;};
  const status=doc.getElementById('record-status')!;
  const total=doc.getElementById('expense-total')!;
  const add=doc.getElementById('add-expense')!;
  const clear=doc.getElementById('clear-record')!;
  const print=doc.getElementById('print-record')!;
  const review=doc.getElementById('review-record')!;
  const inputs=doc.getElementById('record-inputs')!;
  function setReview(active:boolean){
    inputs.setAttribute('data-review',String(active));
    review.setAttribute('aria-pressed',String(active));
    review.textContent=active?'Return to editing':'Review print entries';
  }
  function reset(row:HTMLElement) {
    for(const field of fields(row)){
      if(field.tagName==='SELECT'){
        const select=field as HTMLSelectElement;
        select.selectedIndex=Math.max(0,Array.from(select.options).findIndex(o=>o.defaultSelected));
      }else if(field.type==='checkbox') (field as HTMLInputElement).checked=false;
      else field.value='';
    }
  }
  function update(){
    status.textContent='';
    root!.querySelectorAll<HTMLElement>('[data-moment]').forEach(row=>{
      const [date,time,clock]=fields(row);
      copy(row,[date.value||'____________',time.value||'_______',clock.value].join(' · '));
    });
    const choice=root!.querySelector<HTMLElement>('[data-choice]')!;
    copy(choice,fields(choice)[0].value);
    root!.querySelectorAll<HTMLInputElement>('input[type=checkbox]').forEach(box=>{
      box.parentElement!.querySelector('[data-check]')!.textContent=box.checked?'[x]':'[ ]';
    });
    const lines=rows();
    const amounts=lines.map(row=>{
      const [,,currency,amount]=fields(row);
      return {currency:currency.value,amount:amount.value};
    });
    const {invalid,summary}=receiptTotals(amounts);
    total.textContent=summary;
    lines.forEach((row,i)=>{
      const [kind,date,currency,amount]=fields(row);
      const error=invalid.includes(i);
      amount.setAttribute('aria-invalid',String(error));
      const started=amount.value || date.value || kind.value!==(kind as HTMLSelectElement).options[0].textContent ||
        currency.value!==(currency as HTMLSelectElement).options[0].textContent;
      copy(row,started?[kind.value,date.value||'____________',currency.value,
        error?'Invalid amount':amount.value||'______'].join(' · '):'');
    });
    return invalid.length ? fields(lines[invalid[0]])[3] : null;
  }
  root.addEventListener('input',update);
  root.addEventListener('change',update);
  add.onclick=()=>{
    const lines=rows();
    const next=lines[0].cloneNode(true) as HTMLElement;
    reset(next);
    next.querySelector('label span')!.textContent='Expense '+(lines.length+1);
    fields(next).forEach(field=>field.setAttribute('aria-label',
      field.getAttribute('aria-label')!.replace('Expense 1','Expense '+(lines.length+1))));
    expenses.append(next);
    update();
    fields(next)[0].focus();
  };
  function wipe(){
    setReview(false);
    rows().slice(4).forEach(row=>row.remove());
    reset(root!);
    update();
    status.textContent='Worksheet cleared.';
  }
  clear.onclick=()=>{
    if(win.confirm('Clear every timeline entry, receipt and checklist item?')) wipe();
  };
  function validate(){
    const error=update();
    if(error){
      setReview(false);
      error.focus();
      status.textContent='Use up to seven digits and two decimal places. Correct the amount before reviewing or printing.';
    }
    return !error;
  }
  review.onclick=()=>{
    if(review.getAttribute('aria-pressed')==='true') setReview(false);
    else if(validate()) setReview(true);
  };
  review.hidden=false;
  print.onclick=()=>{
    if(!validate()) return;
    doc.body.classList.add('print-trip');
    try{win.print();}
    catch{doc.body.classList.remove('print-trip');status.textContent='Printing failed. Try Print record again. Browser printing leaves the worksheet blank.';}
  };
  win.addEventListener('beforeprint',update);
  win.addEventListener('afterprint',()=>doc.body.classList.remove('print-trip'));
  win.addEventListener('pagehide',()=>{doc.body.classList.remove('print-trip');wipe();});
  update();
  add.hidden=false;
  doc.getElementById('record-actions')!.hidden=false;
}
