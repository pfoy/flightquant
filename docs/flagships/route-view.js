'use strict';
const byId = id => document.getElementById(id);
const {pairs, period, excluded, label, version} = JSON.parse(byId('report').textContent);
const route = byId('route'), mode = byId('mode'), pair = byId('pair');
const saved = new Set();
const current = byId('current'), list = byId('list');
const ids = pairs.map((_, i) => String(i));
const direction = p => p.group.split('/')[0];
const groupLabel = group => {
  const [,kind,filter] = group.split('/');
  return kind === 'windows' ? 'Times on '+filter : 'Airlines · '+(filter || 'All day');
};
function add(parent, tag, value) {
  const el = document.createElement(tag);
  if (value !== undefined) el.textContent = value;
  parent.append(el);
  return el;
}
function choose(select, choices, title, initial) {
  select.replaceChildren();
  for (const key of new Set(choices)) add(select,'option',title(key)).value = key;
  if (choices.includes(initial)) select.value = initial;
}
function filters(id) {
  const wanted = pairs[id];
  const options = pairs.filter(p => direction(p) === route.value)
    .sort((a,b) => Number(b.group.includes('/windows/'))-Number(a.group.includes('/windows/')));
  choose(mode,options.map(p => p.group),groupLabel,wanted?.group);
  pairOptions(id);
}
function pairOptions(id) {
  choose(pair, ids.filter(i => pairs[i].group === mode.value),
    i => pairs[i].options.join(' vs '), id);
}
function render(parent, id) {
  const p = pairs[id];
  const box = add(parent,'article');
  add(box,'small',label+' · '+period);
  add(box,'h2',direction(p).replace('-', ' → ')+' · '+groupLabel(p.group));
  const months = p.sharedMonths;
  add(box,'p',months.length+' shared months of 12');
  if (months.length && months.length < 12) add(box,'small',months.join(', '));
  const [,kind,carrier] = p.group.split('/');
  const relevant = kind === 'windows' ? [carrier] : p.options;
  const missing = excluded.filter(x => x.direction === direction(p) && relevant.includes(x.reporting))
    .reduce((n,x) => n+x.schedules,0);
  if (missing) add(box,'small',missing+' annual schedules without times across these airlines count only in all-day totals.');
  const table = add(box,'table');
  const head = add(add(table,'thead'),'tr');
  for(const name of ['Measure', ...p.options]) add(head,'th',name).scope='col';
  const body = add(table,'tbody');
  function row(name, values, rates) {
    const tr = add(body,'tr');
    add(tr,'th',name).scope='row';
    values.forEach((v,i) => {
      const td = add(tr,'td');
      if (rates) add(td,'b',rates[i].toFixed(1)+'%');
      add(td,'small',v);
    });
  }
  row('Full year schedules',p.fullSchedules);
  if (!p.matchedCounts) {
    add(box,'p','No shared months. Only annual counts are available.').className='note';
    return;
  }
  const {onTimeArrival, cancellation} = p.metrics;
  if (onTimeArrival.eligible && cancellation.eligible) {
    const gap = onTimeArrival.differencePoints;
    const cost = cancellation.differencePoints;
    if (gap * cost > 0 && Math.min(Math.abs(gap),Math.abs(cost)) >= 0.05) {
      add(box,'p',p.options[gap>0 ? 0 : 1]+' had a '+Math.abs(gap).toFixed(1)+
        ' percentage point higher on-time share among completed flights and a '+
        Math.abs(cost).toFixed(1)+' point higher cancellation rate across all schedules.');
    }
  }
  row('Shared schedules',p.matchedCounts.map(r=>r.sched));
  row('Diverted',p.matchedCounts.map(r=>r.div));
  for (const [key,name,top] of [['onTimeArrival','On time','ontime'],['arrival60Plus','60+ min late','late60'],['cancellation','Cancelled','canc']]) {
    const m = p.metrics[key];
    row(name,p.matchedCounts.map((r,i)=>r[top]+' / '+m.denominators[i]),m.ratesPct);
    if (!m.eligible) add(box,'p',name+' rate withheld · '+m.reasons.join(', ')).className='note';
    if (m.sensitiveMonths?.length) add(box,'p',name+' · The order or a tie changes when one month is removed ('+m.sensitiveMonths.join(', ')+').').className='note';
    if (m.sensitiveWeights) add(box,'p',name+' · Giving each month equal weight changes the order or a tie.').className='note';
  }
  p.matchedCounts.forEach((r,i)=>{
    if (r.unknown || r.missingMinutes) add(box,'small',p.options[i]+' · '+r.unknown+' missing arrival classifications, '+r.missingMinutes+' missing delay times.');
  });
}
function draw() {
  current.replaceChildren();
  list.replaceChildren();
  byId('link').hidden = true;
  byId('message').textContent = '';
  render(current,pair.value);
  document.body.classList.toggle('has-list',saved.size>0);
  byId('save').disabled = saved.has(pair.value);
  byId('save').textContent = saved.has(pair.value) ? 'On shortlist' : 'Add to shortlist';
  byId('print').textContent = saved.size ? 'Print shortlist ('+saved.size+')' : 'Print comparison';
  if (saved.size) add(list,'h2','Shortlist · '+saved.size);
  for (const id of saved) {
    render(list,id);
    const remove = add(list.lastElementChild,'button','Remove from shortlist');
    remove.onclick = () => {saved.delete(id); update(); byId('save').focus();};
  }
}
function fragment() {
  return '#'+new URLSearchParams({v:version,p:pair.value,s:[...saved].join(',')});
}
function update() {
  draw();
  try {history.replaceState(null,'',fragment());}
  catch {location.hash=fragment();}
}
function restore() {
  const params = new URLSearchParams(location.hash.slice(1));
  const valid = params.get('v')===version && ids.includes(params.get('p'));
  const id = valid ? params.get('p') : ids.find(i=>pairs[i].group.includes('/windows/')) || '0';
  choose(route,pairs.map(direction),v=>v.replace('-', ' → '),direction(pairs[id]));
  filters(id);
  saved.clear();
  const wanted = (params.get('s')||'').split(',').filter(Boolean);
  if (valid) for (const item of wanted) if (ids.includes(item)) saved.add(item);
  draw();
  if (location.hash && (!valid || saved.size!==wanted.length))
    byId('message').textContent='Some selections were unavailable in this review. Check the direction and shortlist.';
}
route.onchange = () => {filters(); update();};
mode.onchange = () => {pairOptions(); update();};
pair.onchange = update;
byId('save').onclick = () => {saved.add(pair.value); update(); byId('message').textContent='Saved to shortlist.';};
byId('print').onclick = () => window.print();
byId('share').onclick = async () => {
  const link = byId('link');
  link.value = (location.protocol==='file:' ? '' : location.href.split('#')[0])+fragment();
  link.hidden=false;
  link.select();
  try {
    await navigator.clipboard.writeText(link.value);
    byId('message').textContent='View copied.';
  } catch {byId('message').textContent='Copy the selected link.';}
};
window.addEventListener('hashchange',restore);
restore();
byId('app').hidden=false;
