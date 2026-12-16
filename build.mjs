import {createHash} from 'node:crypto';
import {categories,realDate,kindName,seriesItem} from './catalog.mjs';
import {readFileSync, writeFileSync, cpSync, mkdirSync, existsSync, readdirSync, rmSync} from 'node:fs';
import {parse} from 'yaml';
import {formatter, esc} from './format.mjs';
import {weeks, topics} from './reading.mjs';
import {plate} from './art.mjs';

const site = 'https://ziangwu-77.github.io';
const owner = 'https://github.com/ZiangWu-77';
const blog = 'Ziang Wu';
const series = '生成模型的数学笔记';
const format = formatter();
const inline = text => format(text,true).html;
const num = n=>String(n).padStart(2,'0');
const plain = s=>s.replaceAll('$Z(\\theta)$','Z(θ)').replace(/[$]/g,'');
const paths = {
  search:'M20.5 20.5 16 16 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
  moon:'M20.7 14.2A9.1 9.1 0 0 1 9.8 3.3a9 9 0 1 0 10.9 10.9Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.5 1.5m12.6 12.6 1.5 1.5M4.2 19.8l1.5-1.5M18.3 5.7l1.5-1.5',
  arrow:'M5 19 19 5M6 5h13v13',
  back:'M4 12h16M4 12l7 7M4 12l7-7',
  book:'M12 5.5C9.5 4 6.5 3 2 4v15c4-.9 7-.2 10 1.2 3-1.4 6-2.1 10-1.2V4c-4.5-1-7.5 0-10 1.5v14.7',
  close:'M5 5l14 14M5 19 19 5',
  plus:'M4.5 12h15M12 4.5v15',
  top:'M12 20V4m-7 7 7-7 7 7'
};
const icon = key=>`<svg class="icon ${key}" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[key]}"/></svg>`;
const ext = (label,url)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ${icon('arrow')}</a>`;
const read = file=>readFileSync(file,'utf8');
const output=(file,body)=>{
  mkdirSync('dist/'+file.split('/').slice(0,-1).join('/'), {recursive:true});
  if(file==='write/index.html'){
    const scripts=[...body.matchAll(/<script(?: type="importmap")?>([\s\S]*?)<\/script>/g)];
    const hashes=scripts.map(m=>"'sha256-"+createHash('sha256').update(m[1]).digest('base64')+"'");
    body=body.replace('SCRIPT_HASHES',hashes.join(' '));
  }
  writeFileSync('dist/'+file,body);
};
rmSync('dist',{recursive:true,force:true});
mkdirSync('dist');
for (const f of ['site.css','site.js','mark.svg','format.mjs','write.mjs','catalog.mjs','publish.mjs','archive.mjs','reading.mjs','assets']) {
  if(existsSync(f)) cpSync(f,'dist/'+f,{recursive:true});
}
for(const f of ['fonts','katex.min.css','katex.mjs'])
  cpSync('node_modules/katex/dist/'+f,'dist/'+f,{recursive:true});
cpSync('node_modules/marked/lib/marked.esm.js','dist/marked.mjs');
output('licenses.txt',['marked','katex'].map(id=>id+'\n\n'+read('node_modules/'+id+'/LICENSE')).join('\n\n'));
output('flow.svg',plate());

const posts = [];
for(const file of existsSync('posts')? readdirSync('posts').filter(f=>f.endsWith('.md')) : []){
  if(!/^[a-z0-9][-a-z0-9]{0,119}\.md$/.test(file)) throw Error('Use a lowercase slug for '+file);
  const raw=readFileSync('posts/'+file);
  const sha=createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex');
  const src=raw.toString('utf8').replace(/\r\n/g,'\n');
  const header=src.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  if(!header)throw Error(file+' is missing YAML front matter');
  const meta=parse(header[1]);
  const {title,date,topic,tags=[],draft,kind='article',category=topic?'数学推导':'随想'}=meta;
  if(draft) continue;
  if(typeof title!=='string'||!title.trim()||!realDate(date)||!Array.isArray(tags)||tags.some(t=>typeof t!=='string')||!['article','journal'].includes(kind)||typeof category!=='string'||!category.trim())
    throw Error('Check title, date and tags in '+file);
  if(topic && !topics.some(t=>t[0]===topic))throw Error('Unknown topic in '+file);
  if(topic && posts.some(p=>p.topic===topic))throw Error('Duplicate topic '+topic);
  const body=src.slice(header[0].length).trim();
  if(!body)throw Error('Empty note '+file);
  const titleRender=format(title,true);
  if(titleRender.errors.length)throw Error(file+': '+titleRender.errors.join('\n'));
  const rendered=format(body);
  if(rendered.errors.length)throw Error(file+': '+rendered.errors.join('\n'));
  const slug=file.slice(0,-3);
  const entry={slug,title,date,kind,category,topic,tags,body,sha,url:'/notes/'+slug+'/'};
  posts.push({...entry,...rendered});
  output('sources/'+slug+'.json',JSON.stringify(entry));
}
posts.sort((a,b)=>b.date.localeCompare(a.date)||a.url.localeCompare(b.url));
const entries=posts.map(({body,html,toc,errors,labels,...rest})=>rest);
const events=[...entries,seriesItem].sort((a,b)=>b.date.localeCompare(a.date));
output('entries.json',JSON.stringify(entries));
const search = topics.map(([id,title,...refs],i)=>({
  title:plain(title),url:'/reading/#'+id,kind:'问题 '+num(i+1),
  text:weeks.find(w=>w.topics.some(t=>t[0]===id)).title+' '+id+' '+refs.map(r=>r[0]).join(' ')
}));
for(const p of posts) search.unshift({title:plain(p.title),url:p.url,kind:p.date,text:kindName[p.kind]+' '+p.category+' '+p.tags.join(' ')+' '+p.body});
output('search.json',JSON.stringify(search));

const revision=createHash('sha256').update(read('site.css')+read('site.js')+read('format.mjs')+read('write.mjs')+read('archive.mjs')+read('publish.mjs')+read('catalog.mjs')).digest('hex').slice(0,10);
for(const name of ['write.mjs','archive.mjs']){
  output(name,read(name).replace(/from '(\.\/\w+\.mjs)'/g,"from '$1?v="+revision+"'"));
}
function page(title,body,type='home',url='/'){
  const writer=type==='writer';
  const navItem=(name,label,path)=>'<a '+(type===name?'aria-current="page" ':'')+'href="'+path+'">'+label+'</a>';

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="referrer" content="no-referrer">
${writer?`<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' SCRIPT_HASHES; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://api.github.com; object-src 'none'; form-action 'none'; base-uri 'none'">`:''}
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(plain(title))} · ${blog}</title>
<meta name="description" content="${esc(plain(title))} · Ziang Wu 的数学推导、论文阅读与研究笔记">
${writer || type==='error'?'<meta name="robots" content="noindex,nofollow">':'<link rel="canonical" href="'+site+url+'">'}
<link rel="icon" type="image/svg+xml" href="/mark.svg">
<link rel="alternate" type="application/rss+xml" title="Ziang Wu" href="/feed.xml">
<script>try{document.documentElement.dataset.theme=localStorage.getItem('notes.theme')|| (matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch{}</script>
<link rel="stylesheet" href="/katex.min.css">
<link rel="stylesheet" href="/site.css?v=${revision}">
<script defer src="/site.js?v=${revision}"></script>
${['home','archive','journal','articles'].includes(type)?'<script type="module" src="/archive.mjs?v='+revision+'"></script>':''}
${writer?'<script type="importmap">{"imports":{"marked":"/marked.mjs","katex":"/katex.mjs"}}</script><script type="module" src="/write.mjs?v='+revision+'"></script>':''}
</head>
<body class="${type}" id="top">
<a class="skip" href="#main">跳到正文</a>
<header><div class="wrap bar">
<a class="brand" href="/"><img width="35" height="35" src="/mark.svg" alt="">Ziang Wu</a>
<nav aria-label="主导航">
<div class="links">${navItem('home','首页','/')}${navItem('articles','文章','/notes/')}${navItem('journal','日记','/journal/')}${navItem('reading','专题','/reading/')}${navItem('archive','归档','/archive/')}</div>
<i></i><a href="/write/" class="pen" aria-label="写笔记" title="写笔记"><svg class="icon" viewBox="0 0 24 24"><path d="m15 5 4 4M4 20l4.5-1L21 6.5a1.5 1.5 0 0 0 0-2l-1.5-1.5a1.5 1.5 0 0 0-2 0L5 15.5Z"/></svg></a>
<button id="find" aria-label="搜索" title="搜索  /">${icon('search')}</button>
<button id="theme" aria-label="切换明暗主题" title="切换明暗主题">${icon('moon')}${icon('sun')}</button>
</nav></div></header>
<main class="wrap" id="main">${body}</main>
<footer class="wrap"><span>© Ziang Wu</span>${ext("GitHub",owner)}<a href="/feed.xml">RSS</a><a href="#top">回到顶部 ${icon('top')}</a></footer>
<dialog id="finder" aria-label="搜索笔记"><div class="query">${icon('search')}<input type="search" id="q" autocomplete="off" placeholder="搜索问题、文章和公式" aria-label="搜索关键词"><button aria-label="关闭搜索">${icon('close')}</button></div><div id="results" aria-live="polite"></div></dialog>
</body></html>`;
}
const row=p=>`<a class="row" href="${p.url}"><span>${inline(p.title)}</span><time>${p.date}</time></a>`;
function question([id,title,...refs]){
  const i=topics.findIndex(q=>q[0]===id);
  const note=posts.find(p=>p.topic===id);
  const start=`<span class="number">${num(i+1)}</span><span class="question">${inline(title)}</span>`;
  if(note)return `<a href="${note.url}" class="published line" id="${id}">${start}<span>读笔记 →</span></a>`;
  return `<details id="${id}"><summary class="line">${start}${icon('plus')}</summary>
  <div class="references">${refs.map(r=>ext(...r)).join('')}<a href="/write/#${id}">写这篇笔记 →</a><a class="permalink" href="#${id}">#${num(i+1)}</a></div></details>`;
}
const seriesPage=`<div class="hero">
<div class="intro"><div class="eyebrow"><b></b>READING SERIES</div>
<h1>${series}</h1>
<p>把论文里一句 <em lang="en">“It is easy to show”</em> 展开来写。</p></div>
<img src="/flow.svg" width="440" height="216" alt="" fetchpriority="high">
</div>
<div class="layout" id="reading"><aside><div class="rail">
<div class="rail-title">四周目录 <span>·</span> ${topics.length} 个问题</div>
${weeks.map((w,i)=>`<a href="#week-${i+1}"><span>${num(i+1)}</span>${w.short}</a>`).join('')}
</div></aside>
<div class="weeks">${weeks.map((w,i)=>`<section id="week-${i+1}">
<div class="week-title"><h2>${w.title}</h2><span>Week ${num(i+1)}</span></div>
<div class="sources">${icon('book')}${w.materials.map(r=>ext(...r)).join('<i></i>')}</div>
${w.topics.map(question).join('')}</section>`).join('')}</div></div>`;
output('reading/index.html',page(series,seriesPage,'reading','/reading/'));
const byCategory=[...new Set([...categories,...posts.map(p=>p.category)])];
const byTag=[...new Set(events.flatMap(p=>p.tags))];
const catURL=cat=>'/archive/?category='+encodeURIComponent(cat);
const meta=p=>`<time datetime="${p.date}">${p.date}</time><span>·</span><a href="${catURL(p.category)}">${esc(p.category)}</a><span>·</span>${kindName[p.kind]}`;
const side=`<aside class="sidebar">
 <section class="calendar" aria-label="写作日历"><div class="month"><h3>记录日历</h3><span id="month"></span><button data-step="-1" aria-label="上个月">‹</button><button data-step="1" aria-label="下个月">›</button></div>
 <div class="dates">${[...'一二三四五六日'].map(d=>'<small>'+d+'</small>').join('')}</div>
 <div class="dates" id="days"></div><div class="daylinks"><button id="now">回到今天</button><a href="/write/?kind=journal">记一笔 ＋</a></div></section>
 <section><h3>分类</h3>${byCategory.map(cat=>`<a class="cat" href="${catURL(cat)}">${esc(cat)}<small>${events.filter(p=>p.category===cat).length}</small></a>`).join('')}</section>
 <section><h3>标签</h3><div class="tags">${byTag.map(t=>`<a href="/archive/?tag=${encodeURIComponent(t)}"># ${esc(t)}</a>`).join('')}</div></section>
 </aside>`;
const seriesCard=`<article class="series-card"><div class="meta">${meta(seriesItem)}</div>
 <h2><a href="/reading/">${series} ${icon('arrow')}</a></h2>
 <p>从分数匹配到路径空间，用四周时间，逐个推敲 14 个问题。</p>
 <div class="week-list">${weeks.map((w,i)=>`<a href="/reading/#week-${i+1}"><small>${num(i+1)}</small><span>${w.title}</span><em>${w.topics.length} 题</em></a>`).join('')}</div></article>`;
function excerpt(p){
  // Take a complete paragraph when it contains math. Avoid cutting a LaTeX expression in half.
  const first=p.body.split(/\n\s*\n/).map(t=>t.trim()).find(t=>t&&!/^(?:#|\x60\x60\x60|\$\$|\\begin|\\\[|!\[)/.test(t));
  if(!first || /\\(?:eqref|ref)\{/.test(first))return '';
  if(first.length>145)return /\$|\\\(/.test(first)?'':esc(first.slice(0,145))+'…';
  return inline(first);
}
const postCard=p=>`<article class="snippet"><div class="meta">${meta(p)}</div>
 <h2><a href="${p.url}">${inline(p.title)}</a></h2>
 <p>${excerpt(p)}</p>
 <a class="readmore" href="${p.url}">阅读全文 →</a></article>`;
const hero=`<div class="hero"><div class="intro"><div class="eyebrow"><b></b>RESEARCH NOTES</div>
  <h1>研究笔记与日常</h1><p>把论文里一句 <em lang="en">“It is easy to show”</em> 展开来写。</p></div>
  <img src="/flow.svg" width="440" height="216" alt="" fetchpriority="high"></div>`;
const mainLayout=content=>`<div class="journal-layout"><div class="stream">${content}</div>${side}</div>`;
const heading=(title,action)=>`<div class="stream-head"><h2>${title}</h2>${action}</div>`;
const blank=(sentence,url,label)=>`<div class="blank"><p>${sentence}</p><a href="${url}">${label} →</a></div>`;
const home=hero+mainLayout(heading('最近更新','<a href="/archive/">全部归档 →</a>')+
  events.slice(0,10).map(e=>e.kind==='series'?seriesCard:postCard(posts.find(p=>p.slug===e.slug))).join('')+
  (posts.length?'':`<section class="quick"><h3>今天的日记</h3><a href="/write/?kind=journal">写下一个想法 →</a></section>`));
output('index.html',page('研究笔记与日常',home));
const long=posts.filter(p=>p.kind==='article');
const short=posts.filter(p=>p.kind==='journal');
const articles=heading('文章','<a href="/write/?kind=article">写文章 ＋</a>')+
 (long.length?long.map(postCard).join(''):blank('还没有公开的长文。第一篇可以从一个推导开始。','/reading/','浏览阅读专题'));
output('notes/index.html',page('文章',mainLayout(articles),'articles','/notes/'));
const journals=heading('日记','<a href="/write/?kind=journal">记一笔 ＋</a>')+
 (short.length?short.map(p=>`<article class="snippet"><div class="meta">${meta(p)}</div>
 <h2><a href="${p.url}">${inline(p.title)}</a></h2><div class="prose">${p.html.replace(/(id="|href="#)(eq-|formula-|section-)/g,'$1'+p.slug+'-$2')}</div><a class="readmore" href="${p.url}">查看单篇 →</a></article>`).join(''):blank('今天读到了什么？一句话、一行公式，都可以单独记下来。','/write/?kind=journal','写今天的日记'));
output('journal/index.html',page('日记',mainLayout(journals),'journal','/journal/'));
const months=[...new Set(events.map(p=>p.date.slice(0,7)))];
const select=(name,label,options)=>`<select aria-label="${label}" name="${name}"><option value="">全部${label}</option>${options.map(([key,value])=>`<option value="${esc(key)}">${esc(value)}</option>`).join('')}</select>`;
const archive=heading('归档','<a href="/archive/">清除筛选</a>')+`<form id="filters">
 ${select('kind','类型',Object.entries(kindName))}${select('category','分类',byCategory.map(x=>[x,x]))}
 ${select('tag','标签',byTag.map(x=>[x,x]))}${select('date','月份',months.map(x=>[x,x]))}
 </form><div id="archiveItems" aria-live="polite">${events.map(row).join('')}</div>`;
output('archive/index.html',page('归档',mainLayout(archive),'archive','/archive/'));
for(const p of posts){
  const item=topics.find(t=>t[0]===p.topic);
  const nav=p.toc.filter(t=>t.depth<=3).map(t=>`<a class="depth-${t.depth}" href="#${t.id}">${t.text}</a>`).join('');
  const related=posts.filter(r=>p!==r&&r.tags.some(t=>p.tags.includes(t))).slice(0,4);
  const body=`<div class="layout note-layout">
  <aside><div class="rail"><a href="${item?'/reading/#'+item[0]:p.kind==='journal'?'/journal/':'/notes/'}">${icon('back')} ${item?'阅读目录':p.kind==='journal'?'日记':'全部文章'}</a>${nav}</div></aside>
  <article><div class="meta">${meta(p)}　<a class="edit-link" href="/write/?edit=${p.slug}">编辑</a></div>
  <h1>${inline(p.title)}</h1>
  <div class="prose">${p.html}</div>
  <div class="tags">${p.tags.map(tag=>`<a href="/archive/?tag=${encodeURIComponent(tag)}"># ${esc(tag)}</a>`).join('')}</div>
  ${item?'<div class="note-refs"><h2>阅读材料</h2>'+item.slice(2).map(r=>ext(...r)).join('')+'</div>':''}
  ${related.length?'<section class="related"><h2>相关文章</h2>'+related.map(row).join('')+'</section>':''}
  </article></div>`;
  output(p.url.slice(1)+'index.html',page(p.title,body,'note',p.url));
}
output('write/index.html',page('写笔记',read('writer.html'),'writer','/write/'));
output('404.html',page('未找到页面','<div class="narrow"><h1>没有找到这篇笔记</h1><a href="/">返回阅读目录</a></div>','error'));
output('feed.xml',`<?xml version="1.0" encoding="utf-8"?><rss version="2.0"><channel><title>Ziang Wu</title><link>${site}/</link><description>数学与生成模型研究笔记</description>${posts.map(p=>`<item><title>${esc(plain(p.title))}</title><link>${site+p.url}</link><guid>${site+p.url}</guid><pubDate>${new Date(p.date+'T00:00:00Z').toUTCString()}</pubDate></item>`).join('')}</channel></rss>`);
console.log(weeks.length+' weeks, '+topics.length+' questions, '+posts.length+' published notes.');
