const $ = s=>document.querySelector(s);
$('#theme').onclick=()=>{
  const el=document.documentElement;
  el.dataset.theme=el.dataset.theme==='dark'?'light':'dark';
  try{ localStorage.setItem('notes.theme',el.dataset.theme); }catch{}
};
const rail=[...document.querySelectorAll('.rail a[href^="#"]')];
const targets=rail.map(link=>document.getElementById(link.hash.slice(1)));
function highlight(){
  let index=targets.findLastIndex(el=>el.getBoundingClientRect().top<155);
  if(scrollY+innerHeight>=document.documentElement.scrollHeight-3)index=targets.length-1;
  rail.forEach((a,i)=>a.classList.toggle('active',i===Math.max(index,0)));
}
function reveal(){
  if(document.body.classList.contains('home') && /^#(week-\d|reading|[a-z][a-z-]*)$/.test(location.hash) && !document.getElementById(location.hash.slice(1))){
    location.replace('/reading/'+location.hash);return;
  }
  const target=document.getElementById(location.hash.slice(1));
  if(target?.classList.contains('eqanchor')){
    const eq=target.closest('.equation');eq.scrollIntoView({block:'center'});
    eq.classList.add('lit');setTimeout(()=>eq.classList.remove('lit'),1600);
  }
  if(target?.tagName==='DETAILS')target.open=true;
  highlight();
}
window.addEventListener('hashchange',reveal);
window.addEventListener('scroll',highlight,{passive:true});
reveal();
const dialog=$('#finder'), q=$('#q'), results=$('#results');
let records;
function search(){
  if(!records)return;
  results.replaceChildren();
  const words=q.value.toLowerCase().trim().split(/\s+/);
  const matches=records.filter(item=>words.every(w=>(item.title+' '+item.text).toLowerCase().includes(w)));
  if(!matches.length)results.textContent='没有匹配的内容，试试另一个关键词。';
  for(const item of matches.slice(0,60)){
    const a=document.createElement('a'), kind=document.createElement('small');
    kind.textContent=item.kind; a.append(kind,item.title);a.href=item.url;
    a.onclick=()=>{dialog.close();if(a.hash===location.hash)reveal()};
    results.append(a);
  }
}
async function openSearch(){
  if(dialog.open)return;
  dialog.showModal();q.value='';q.focus();
  results.textContent='正在载入…';
  try{records ??= await (await fetch('/search.json')).json();search()}
  catch{results.textContent='无法读取目录，请检查网络后重试。'}
}
$('#find').onclick=openSearch;
dialog.querySelector('button').onclick=()=>dialog.close();
dialog.onclick=e=>{ if(e.target===dialog)dialog.close() };
q.oninput=search;
q.onkeydown=e=>{if(e.key==='Enter')results.querySelector('a')?.click()};
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]:not(#finder)'))return;
  if((e.key==='/'&&!/input|textarea|select/i.test(e.target.tagName))||((e.ctrlKey||e.metaKey)&&e.key==='k')){
    e.preventDefault();openSearch();
  }
});
for(const pre of document.querySelectorAll('.note pre')){
  const button=document.createElement('button');
  button.textContent='复制';button.className='copy';
  button.onclick=async()=>{try{
    await navigator.clipboard.writeText(pre.querySelector('code').textContent);
    button.textContent='已复制';
  }catch{button.textContent='请手动复制'}
  setTimeout(()=>button.textContent='复制',1800)};
  pre.prepend(button);
}

// A one-way, user-initiated download for old browser drafts. No network requests.
if ($('#download-drafts')) {
  const drafts=new Map();
  try {
    for(const key of Object.keys(localStorage)){
      if(!/^ziang\.draft\.v[12]\./.test(key))continue;
      try {
        const n=JSON.parse(localStorage.getItem(key));
        if(typeof n?.body!=='string'||n.saved||(!n.body.trim()&&!n.title?.trim()))continue;
        const id=n.slug||key;
        if(key.startsWith('ziang.draft.v1.')&&drafts.has(id))continue;
        const text=s=>typeof s==='string'?s:'';
        drafts.set(id,{title:text(n.title),body:n.body,date:text(n.date),kind:text(n.kind),category:text(n.category),
          topic:text(n.topic),tags:Array.isArray(n.tags)?n.tags.map(text):text(n.tags).split(/[,，]/).filter(Boolean)});
      }catch{}
    }
    $('#legacy').textContent=drafts.size?'本浏览器有 '+drafts.size+' 份未发布的草稿。':'本浏览器没有待迁移的草稿。';
    $('#download-drafts').hidden=!drafts.size;
    $('#download-drafts').onclick=()=>{
      const link=document.createElement('a');
      link.download='ziang-drafts.json';
      link.href=URL.createObjectURL(new Blob([JSON.stringify([...drafts.values()])],{type:'application/json'}));
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000);
    };
  }catch{$('#legacy').textContent='浏览器未允许访问旧草稿。'}
}
