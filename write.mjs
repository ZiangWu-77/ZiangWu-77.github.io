import {topics} from './reading.mjs';
import {formatter} from './format.mjs';
import {markdown,connect,seal,unseal,validSlug} from './publish.mjs';
import {categories,dayKey,realDate,kindName,repoURL} from './catalog.mjs';

const $=id=>document.getElementById(id);
const fmt=formatter({preview:true}), topic=$('topic'), body=$('body'), files=$('files');
const prefix='ziang.draft.v2.',vaultKey='ziang.auth.v1';
const template='## 直觉\n\n\n\n## 推导\n\n\n\n## 容易漏掉的条件\n\n\n\n## 和实验的联系\n\n';
const store={
  get(k){try{return localStorage.getItem(k)}catch{return null}},
  put(k,v){try{localStorage.setItem(k,v);return true}catch{return false}},
  remove(k){try{localStorage.removeItem(k)}catch{}}
};
let api,entries=[],active,loading=true,publishing=false,timer,errors=[],loginIntent=false;
const recent=new Map(), drafts=new Map();
let checkRevision;
const uid=()=>crypto.randomUUID().slice(0,12);
const display=s=>s.replace('$Z(\\theta)$','Z(θ)').replaceAll('$','');
const makeTitle=(n)=>n.title.trim()||(n.kind==='journal'?n.date+' 随记':'');
const notice=(text='',bad=false)=>{
  $('message').className=bad?'warn':'';
  $('message').textContent=text;
};
const say=s=>$('saveState').textContent=s;
function setBusy(){
  $('workspace').disabled=loading||publishing;
  for(const id of ['article','journal','publish','files','export','login'])$(id).disabled=loading||publishing;
}
function draftList(){
  files.length=1;
  function group(label,rows){
    if(!rows.length)return;
    const g=document.createElement('optgroup');g.label=label;
    for(const [name,value] of rows)g.append(new Option(name,value));
    files.append(g);
  }
  group('新建',[['＋ 文章','new:article'],['＋ 日记','new:journal']]);
  group('本机草稿',[...drafts.values()].filter(x=>!x.saved).sort((a,b)=>b.modified-a.modified)
    .map(n=>[n.date+' · '+display(makeTitle(n)||'无标题'),'draft:'+n.slug]));
  group('已发布',entries.map(n=>[n.date+' · '+display(n.title),'edit:'+n.slug]));
  files.value='';
}
function recover(){
  try{
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);
      if(!key?.startsWith(prefix)&&!key?.startsWith('ziang.draft.v1.'))continue;
      let n;
      try{n=JSON.parse(store.get(key))}catch{continue}
      if(!validSlug(n?.slug)||typeof n.body!=='string')continue;
      if(key.startsWith(prefix))drafts.set(n.slug,n);
      else if(!store.get(prefix+n.slug))drafts.set(n.slug,{...n,category:n.topic?'数学推导':'随想',kind:'article',
        tags:(n.tags||'').split(/[,，]/).filter(Boolean),topic:key.split('.').pop()==='general'?'':key.split('.').pop()});
    }
  }catch{}
}
function fresh({kind='article',date,category,id}={}){
  const t=topics.find(t=>t[0]===id);
  const when=realDate(date)?date:dayKey();
  return {slug:t?t[0]:(kind==='journal'?'day-':'note-')+when+'-'+uid(),
    kind,date:when,category:category||(t?'数学推导':kind==='journal'?'随想':'论文阅读'),
    tags:t?['生成模型']:[],title:t?.[1]||'',body:t?template:'',topic:t?.[0]||''};
}
function current(){
  return {...active,topic:topic.value,title:$('title').value,date:$('date').value,body:body.value,
    tags:[...new Set($('tags').value.split(/[,，]/).map(s=>s.trim()).filter(Boolean))],
    category:$('category').value.trim()};
}
function remember(n){
  drafts.set(n.slug,n);
  const saved=store.put(prefix+n.slug,JSON.stringify(n));
  say(saved?(n.saved?'已提交':'草稿已保存'):'仅当前页面，请下载备份');
  return saved;
}
function mode(kind){
  active.kind=kind;
  for(const id of ['article','journal'])$(id).setAttribute('aria-pressed',String(kind===id));
  $('title').placeholder=kind==='journal'?'日记标题（可留空）':'文章标题';
  body.placeholder=kind==='journal'?'今天在想什么？':'从一个问题开始…';
}
function preview(){
  const n=current();
  const heading=fmt(makeTitle(n),true),result=fmt(n.body);
  const pos=$('preview').scrollTop;
  $('preview').innerHTML=(heading.html?'<h2>'+heading.html+'</h2>':'')+result.html;
  $('preview').scrollTop=pos;
  errors=heading.errors.concat(result.errors);
  $('feedback').textContent=errors[0]||'';
  $('wordcount').textContent=n.body.replace(/\s+/g,'').length+' 字';
}
function rememberLocation(n){
  let suffix;
  if(n.sha)suffix='?edit='+n.slug;
  else if(drafts.has(n.slug))suffix='?draft='+n.slug;
  else if(n.topic)suffix='#'+n.topic;
  else suffix='?'+new URLSearchParams({kind:n.kind,date:n.date,category:n.category});
  if(location.search+location.hash!==suffix)history.replaceState(null,'','/write/'+suffix);
}
function update(){
  if(loading||publishing)return;
  notice();
  clearTimeout(checkRevision);
  active={...current(),saved:false,modified:Date.now()};
  remember(active);rememberLocation(active);
  clearTimeout(timer);timer=setTimeout(()=>{preview();draftList()},145);
}
function show(n,label){
  active={...n};clearTimeout(timer);clearTimeout(checkRevision);notice();
  mode(n.kind);
  for(const field of ['title','date','category','body'])$(field).value=n[field]||'';
  $('tags').value=n.tags.join('，');topic.value=n.topic||'';
  $('publish').textContent=n.sha?'更新文章':'发布';
  say(label);preview();draftList();
  $('preview').scrollTop=0;body.scrollTop=0;
  rememberLocation(n);
}
async function openDoc(action,slug,opts={}){
  loading=true;setBusy();notice();
  try{
    const cached=drafts.get(slug);
    if(action==='draft'&&cached)return show(cached,'已恢复本机草稿');
    if(action==='draft'&&entries.some(n=>n.slug===slug))return await openDoc('edit',slug);
    if(action==='edit'&&validSlug(slug)){
      let entry=recent.get(slug);
      if(!entry){
        const response=await fetch('/sources/'+slug+'.json',{cache:'no-cache'});
        if(!response.ok){
          if(cached)return show(cached,'已恢复本机版本');
          throw Error('未读取到已发布的文章，请稍后刷新。');
        }
        entry=await response.json();
      }
      if(cached&&!cached.saved){
        show(cached,'已恢复未提交的修改');
        if(cached.sha!==entry.sha)notice('远端已有新版本。请下载本机草稿备份，再打开最新版本。',true);
        const a=document.createElement('button');
        a.textContent='查看线上版本';a.onclick=()=>show(entry,'线上版本');
        $('message').append(' ',a);
      }else show(entry,'线上版本');
    }else if(action==='topic'&&topics.some(t=>t[0]===slug)){
      const known=entries.find(n=>n.topic===slug);
      const draft=[...drafts.values()].find(n=>n.topic===slug);
      if(known)return await openDoc('edit',known.slug);
      if(draft)return show(draft,'已恢复本机草稿');
      show(fresh({id:slug}),'新文章');
    }else{
      const kind=slug==='journal'?'journal':'article';
      show(fresh({kind,...opts}),'新'+kindName[kind]);
    }
  }catch(e){notice(e.message,true)}
  finally{loading=false;setBusy();if(!active){$('publish').disabled=true;$('workspace').disabled=true;$('export').disabled=true;$('article').disabled=true;$('journal').disabled=true}}
}
for(const field of ['title','date','category','tags','body'])$(field).oninput=update;
for(const id of ['article','journal'])$(id).onclick=()=>{
  if(!active||active.kind===id)return;
  if(!active.sha&&!body.value.trim()&&!$('title').value.trim())$('category').value=id==='journal'?'随想':'论文阅读';
  mode(id);
  if(!active.sha&&!drafts.has(active.slug)&&!body.value.trim()&&!$('title').value.trim()){
    active=current();rememberLocation(active);preview();say('新'+kindName[id]);return;
  }
  update();
};
topic.onchange=()=>{
  const target=topics.find(t=>t[0]===topic.value);
  if(target&&!body.value.trim()&&!$('title').value.trim()&&!active.sha){
    const exists=entries.find(n=>n.topic===topic.value);
    if(exists||[...drafts.values()].some(n=>n.topic===topic.value&&n.slug!==active.slug))
      return openDoc('topic',topic.value);
    $('title').value=target[1];body.value=template;
    $('category').value='数学推导';$('tags').value='生成模型';
    if(!active.sha&&!drafts.has(active.slug))active.slug=topic.value;
  }
  update();
};
files.onchange=()=>{if(files.value)openDoc(...files.value.split(':'))};
for(const [id,[left,right,hint]] of Object.entries({
  inline:['$','$',''],block:['\n\n$$\n','\n$$\n\n',''],
  aligned:['\n\n\\begin{align}\n','\n\\end{align}\n\n',''],
  label:['\\label{','}','eq:name'],reference:['\\eqref{','}','eq:name']
})){
  $(id).onclick=()=>{
    const a=body.selectionStart,b=body.selectionEnd,value=body.value.slice(a,b)||hint;
    body.setRangeText(left+value+right,a,b,'end');
    body.setSelectionRange(a+left.length,a+left.length+value.length);body.focus();update();
  };
}
function followLink(e){
  const a=e.target.closest('a');
  if(!a)return;
  e.preventDefault();
  if(/^#(?:sample-)?eq-/.test(a.getAttribute('href'))){
    const node=document.getElementById(decodeURIComponent(a.hash.slice(1)))?.closest('.equation');
    if(node){node.scrollIntoView({block:'nearest'});node.classList.add('lit');setTimeout(()=>node.classList.remove('lit'),1500)}
  }else if(/^https?:/.test(a.href))window.open(a.href,'_blank','noopener,noreferrer');
};
$('preview').onclick=followLink;
$('sampleView').onclick=followLink;
const sampleFmt=formatter({preview:true});
function sample(){
  const result=sampleFmt($('sample').value);
  $('sampleView').innerHTML=result.html.replace(/(id="|href="#)(eq-|formula-|section-)/g,'$1sample-$2');
  $('sampleWarning').textContent=result.errors[0]||'';
}
$('sample').oninput=sample;
$('guide').onclick=()=>{sample();$('latex').showModal()};
for(const button of document.querySelectorAll('[data-close]'))button.onclick=()=>button.closest('dialog').close();
$('export').onclick=()=>{
  const n=current();n.title=makeTitle(n);
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([markdown(n)],{type:'text/markdown;charset=utf-8'}));
  a.download=n.slug+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
};
function authDialog(){
  const stored=store.get(vaultKey);
  $('signedIn').hidden=!api;$('signedOut').hidden=!!api;
  $('tokenFields').hidden=!!stored;$('passField').hidden=!stored&&!$('remember').checked;
  $('forget').hidden=!stored;$('signIn').textContent=stored?'解锁并登录':'验证并登录';
  $('authError').textContent='';
  $('authInfo').textContent=stored?'输入保存时设置的本机口令。解密在浏览器内完成。':
    '默认关闭或刷新页面就会退出。令牌只发送到 GitHub API。';
  if(!$('auth').open)$('auth').showModal();
}
$('login').onclick=()=>{loginIntent=false;authDialog()};
$('remember').onchange=()=>$('passField').hidden=!$('remember').checked;
$('auth').onclose=()=>{$('pass').value='';$('token').value='';$('remember').checked=false};
$('forget').onclick=()=>{store.remove(vaultKey);$('pass').value='';authDialog()};
$('signOut').onclick=()=>{api=null;store.remove(vaultKey);$('login').textContent='登录 GitHub';$('auth').close();notice('已退出登录。')};
$('signIn').onclick=async()=>{
  $('authError').textContent='';$('signIn').disabled=true;
  try{
    const stored=store.get(vaultKey),pass=$('pass').value;
    const token=stored?await unseal(stored,pass):$('token').value.trim();
    const github=await connect(token);
    if(!$('auth').open)return;
    if(!stored&&$('remember').checked&&!store.put(vaultKey,await seal(token,pass)))
      throw Error('浏览器无法保存凭据。请取消加密保存后重试。');
    api=github;
    $('auth').close();$('login').textContent='@'+api.login;
    notice(loginIntent?'已登录。请确认正文，再点击发布。':'GitHub 登录成功。');
  }catch(e){$('authError').textContent=e.message}
  finally{$('signIn').disabled=false}
};
for(const field of ['token','pass'])$(field).onkeydown=e=>{if(e.key==='Enter')$('signIn').click()};
$('publish').onclick=async()=>{
  if(publishing||loading)return;
  clearTimeout(timer);preview();notice();
  const n=current();n.title=makeTitle(n);
  if(errors.length)return notice('请先修正公式或引用错误。',true);
  if(!n.title||!realDate(n.date)||!n.category||!n.body.replace(/^## (直觉|推导|容易漏掉的条件|和实验的联系)$/gm,'').trim())
    return notice('请填写日期、分类和正文。长文还需要标题。',true);
  if(n.topic&&entries.some(x=>x.topic===n.topic&&x.slug!==n.slug))
    return notice('这个问题已有文章，请编辑原文或取消关联。',true);
  if(/github_pat_[a-z0-9_]{20,}/i.test(markdown(n)))return notice('正文疑似包含访问令牌。请移除后再发布。',true);
  if(!api){loginIntent=true;return authDialog()}
  publishing=true;setBusy();say('正在提交…');
  try{
    const result=await api.publish(n);
    const published={...n,sha:result.sha,saved:true,modified:Date.now()};
    recent.set(n.slug,published);entries=[published,...entries.filter(x=>x.slug!==n.slug)];
    drafts.delete(n.slug);store.remove(prefix+n.slug);
    if(n.topic&&n.slug===n.topic)store.remove('ziang.draft.v1.'+n.topic);
    try{if(JSON.parse(store.get('ziang.draft.v1.general'))?.slug===n.slug)
      store.remove('ziang.draft.v1.general')}catch{}
    show(published,'已提交 GitHub');
    const status=document.createElement('a'),view=document.createElement('a');
    status.href=repoURL+'/actions';status.textContent='查看部署';
    view.href='/notes/'+n.slug+'/';view.textContent='打开文章';
    for(const link of [status,view]){link.target='_blank';link.rel='noopener noreferrer'}
    $('message').replaceChildren('已提交 '+result.commit.slice(0,7)+'，正在等待 GitHub Pages 构建。',status);
    let checks=0;
    const verify=async()=>{
      if(active.sha!==result.sha || !active.saved)return;
      try{
        const res=await fetch('/sources/'+n.slug+'.json?v='+result.commit,{cache:'no-store'});
        if(res.ok&&(await res.json()).sha===result.sha){
          if(active.sha===result.sha&&active.saved){say('已上线');$('message').replaceChildren('发布成功。',view)}
          return;
        }
      }catch{}
      if(++checks<24)checkRevision=setTimeout(verify,8000);
      else if(active.sha===result.sha&&active.saved)$('message').replaceChildren('已提交，但尚未确认上线。',status);
    };
    checkRevision=setTimeout(verify,10000);
  }catch(e){
    remember({...n,saved:false,modified:Date.now()});notice(e.message,true);
  }finally{publishing=false;setBusy()}
};
async function init(){
  setBusy();recover();
  try{
    const res=await fetch('/entries.json',{cache:'no-cache'});
    if(!res.ok)throw Error();
    entries=await res.json();
  }catch{notice('没有读到文章索引，请刷新后重试。',true);$('files').disabled=false;return}
  for(const category of new Set([...categories,...entries.map(n=>n.category)]))$('categories').append(new Option(category,category));
  for(const [i,[id,title]] of topics.entries())topic.add(new Option(String(i+1).padStart(2,'0')+'　'+display(title),id));
  draftList();
  const args=new URLSearchParams(location.search);
  if(store.get(vaultKey))$('login').textContent='解锁 GitHub';
  if(args.has('edit'))await openDoc('edit',args.get('edit'));
  else if(args.has('draft'))await openDoc('draft',args.get('draft'));
  else if(location.hash)await openDoc('topic',location.hash.slice(1));
  else await openDoc('new',args.get('kind'),{date:args.get('date'),category:args.get('category')});
}
init();
