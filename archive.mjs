import {seriesItem,kindName,dayKey,matches,monthCells,realDate} from './catalog.mjs';
const $=s=>document.getElementById(s);
const posts=await fetch('/entries.json',{cache:'no-cache'}).then(r=>r.json());
const events=[...posts,seriesItem].sort((a,b)=>b.date.localeCompare(a.date));
const filter=Object.fromEntries(new URLSearchParams(location.search));
let cursor=new Date();
if(filter.date&&realDate(filter.date.slice(0,7)+'-01'))cursor=new Date(filter.date.slice(0,7)+'-01T12:00:00');
cursor.setDate(1);
function calendar(){
  const year=cursor.getFullYear(),month=cursor.getMonth();
  $('month').textContent=year+' / '+String(month+1).padStart(2,'0');
  const cells=monthCells(year,month,events);
  $('days').replaceChildren();
  for(const {day,n,col,count} of cells){
    const cell=document.createElement('a');
    cell.textContent=n;
    cell.href='/archive/?date='+day;
    cell.setAttribute('aria-label',day+'，'+count+' 项记录');
    cell.title=count?day+' · '+count+' 项记录':day;
    if(col)cell.style.gridColumn=col;
    if(day===dayKey())cell.classList.add('today');
    if(count)cell.classList.add('has-record');
    if(day===filter.date)cell.setAttribute('aria-current','date');
    $('days').append(cell);
  }
}
for(const button of document.querySelectorAll('.month button'))button.onclick=()=>{
  cursor.setMonth(cursor.getMonth()+Number(button.dataset.step));calendar();
};
$('now').onclick=()=>{cursor=new Date();cursor.setDate(1);calendar()};
calendar();
const form=$('filters');
if(form){
  const selected=form.elements.namedItem('date');
  if(realDate(filter.date))selected.add(new Option(filter.date,filter.date));
  for(const el of form.elements)if(filter[el.name])el.value=filter[el.name];
  form.onchange=()=>{const params=new URLSearchParams(new FormData(form));location.search=params.toString()};
  const items=$('archiveItems');items.replaceChildren();
  const filtered=events.filter(p=>matches(p,filter));
  let year;
  for(const p of filtered){
    if(p.date.slice(0,4)!==year){
      year=p.date.slice(0,4);
      const h=document.createElement('h3');h.textContent=year;items.append(h);
    }
    const a=document.createElement('a'),title=document.createElement('span'),info=document.createElement('time');
    a.className='row';a.href=p.url;title.textContent=p.title.replaceAll('$','');
    info.textContent=kindName[p.kind]+' · '+p.date.slice(5);
    a.append(title,info);items.append(a);
  }
  if(!filtered.length){
    const div=document.createElement('div'),a=document.createElement('a'),p=document.createElement('p');
    div.className='blank';p.textContent=(realDate(filter.date)?filter.date+' ':'')+'还没有公开记录。';
    const opts=new URLSearchParams({kind:filter.kind==='article'?'article':'journal'});
    if(filter.category)opts.set('category',filter.category);
    if(realDate(filter.date))opts.set('date',filter.date);
    a.href='/write/?'+opts;a.textContent='写一笔 →';div.append(p,a);items.append(div);
  }
}
