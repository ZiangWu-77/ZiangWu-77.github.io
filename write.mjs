import {topics} from './reading.mjs';
import {formatter} from './format.mjs';
const $ = id => document.getElementById(id);
const format=formatter({preview:true});
const fields=['title','date','tags','body'];
const topic=$('topic'), body=$('body'), message=$('message');
const base='https://github.com/ZiangWu-77/ZiangWu-77.github.io';
const template='## 直觉\n\n\n\n## 推导\n\n\n\n## 容易漏掉的条件\n\n\n\n## 和实验的联系\n\n';
const date=new Date();
const today=new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,10);
const key=()=> 'ziang.draft.v1.'+(topic.value || 'general');
const data=()=>Object.fromEntries(fields.map(field=>[field,$(field).value]));
let slug,errors=[],timer;
for(const [i,[id,title]] of topics.entries())topic.add(new Option(String(i+1).padStart(2,'0')+'　'+title.replace('$Z(\\theta)$','Z(θ)'),id));
function preview(){
  const title=format($('title').value,true);
  const result=format(body.value);
  $('preview').innerHTML='<h2>'+title.html+'</h2>'+result.html;
  errors=title.errors.concat(result.errors);
  message.className=errors.length?'warn':'';
  message.textContent=errors[0]||'';
}
function load(){
  let item;
  try{item=JSON.parse(localStorage.getItem(key()))}catch{}
  slug=item?.slug||topic.value||('note-'+today+'-'+crypto.randomUUID().slice(0,6));
  $('title').value=item?.title||topics.find(t=>t[0]===topic.value)?.[1]||'';
  $('date').value=item?.date||today;
  $('tags').value=item?.tags??(topic.value?'生成模型':'');
  body.value=item?.body??(topic.value?template:'');
  $('saveState').textContent=item?'已恢复本地草稿':'尚未修改';
  preview();
}
function update(){
  try {localStorage.setItem(key(),JSON.stringify({...data(),slug}));$('saveState').textContent='已保存到本浏览器'}
  catch{$('saveState').textContent='保存失败，请下载备份'}
  clearTimeout(timer);timer=setTimeout(preview,160);
}
for(const field of fields)$(field).oninput=update;
function loadHash(){
  const id=location.hash.slice(1);
  topic.value=topics.some(t=>t[0]===id)?id:'';
  load();
}
topic.onchange=()=>{history.replaceState(null,'',location.pathname+(topic.value?'#'+topic.value:''));load()};
window.addEventListener('hashchange',loadHash);
loadHash();
for(const [id,[left,right]] of Object.entries({
  inline:['$','$'],block:['\n\n$$\n','\n$$\n\n'],
  aligned:['\n\n$$\n\\begin{aligned}\n','\n\\end{aligned}\n$$\n\n']
})){
  $(id).onclick=()=>{
    const a=body.selectionStart,b=body.selectionEnd;
    body.setRangeText(left+body.value.slice(a,b)+right,a,b,'end');
    body.setSelectionRange(a+left.length,b+left.length);body.focus();update();
  };
}
function markdown(){
  const {title,date,tags,body}=data();
  const labels=tags.split(/[,，]/).map(s=>s.trim()).filter(Boolean);
  return ['---','title: '+JSON.stringify(title),'date: '+JSON.stringify(date),
    ...(topic.value?['topic: '+topic.value]:[]),'tags: '+JSON.stringify(labels),'---','',body.trim(),''].join('\n');
}
$('export').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([markdown()],{type:'text/markdown;charset=utf-8'}));
  a.download=slug+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
};
$('copyMd').onclick=async()=>{
  clearTimeout(timer);preview();
  if(errors.length)return;
  if(!$('title').value.trim()||!$('date').value||!body.value.replace(/^## (直觉|推导|容易漏掉的条件|和实验的联系)$/gm,'').trim()){
    message.textContent='请先填写标题、日期和正文。';return;
  }
  try{await navigator.clipboard.writeText(markdown())}
  catch{message.textContent='无法复制。请下载 Markdown，再上传到仓库的 posts 目录。';return}
  const to=base+'/new/main?filename=posts/'+slug+'.md';
  const a=document.createElement('a');a.textContent='打开 GitHub 编辑器 ↗';a.href=to;a.target='_blank';a.rel='noopener noreferrer';
  message.replaceChildren('已复制。请在新页面粘贴并确认提交。',a);
  a.click();
};
