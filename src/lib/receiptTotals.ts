export const currencies=['USD','EUR','GBP','CAD'] as const;
export type Receipt={amount:string;currency:string};

export function receiptTotals(rows:Receipt[]) {
  const sums=new Map<string,number>();
  const invalid:number[]=[];
  rows.forEach(({amount,currency},index)=>{
    if(!amount) return;
    if(!currencies.some(c=>c===currency) || !/^\d{1,7}([.,]\d{1,2})?$/.test(amount)){
      invalid.push(index);
      return;
    }
    const [whole,fraction='']=amount.split(/[.,]/);
    const cents=Number(whole)*100+Number(fraction.padEnd(2,'0'));
    sums.set(currency,(sums.get(currency)??0)+cents);
  });
  const totals=[...sums].map(([currency,n])=>currency+' '+Math.floor(n/100)+'.'+String(n%100).padStart(2,'0'));
  return {invalid,summary:invalid.length?'Correct the marked expenses before totaling.':
    totals.length ? totals.join(' · ') : 'No expenses entered'};
}
