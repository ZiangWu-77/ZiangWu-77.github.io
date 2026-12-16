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
const pad = (n)=>'第'+'一二三四'[n]+'周';
const read = file=>readFileSync(file,'utf8');
const output=(file,body)=>{
  mkdirSync('dist/'+file.split('/').slice(0,-1).join('/'), {recursive:true});
  writeFileSync('dist/'+file,body);
};
rmSync('dist',{recursive:true,force:true});
mkdirSync('dist');
for (const f of ['site.css','site.js','mark.svg','format.mjs','write.mjs','reading.mjs','assets']) {
  if(existsSync(f)) cpSync(f,'dist/'+f,{recursive:true});
}
for(const f of ['fonts','katex.min.css','katex.mjs'])
  cpSync('node_modules/katex/dist/'+f,'dist/'+f,{recursive:true});
cpSync('node_modules/marked/lib/marked.esm.js','dist/marked.mjs');
output('licenses.txt',['marked','katex'].map(id=>id+'\n\n'+read('node_modules/'+id+'/LICENSE')).join('\n\n'));
output('flow.svg',plate());

const posts = [];
for(const file of existsSync('posts')? readdirSync('posts').filter(f=>f.endsWith('.md')) : []){
  if(!/^[a-z0-9][-a-z0-9]*\.md$/.test(file)) throw Error('Use a lowercase slug for '+file);
  const src=read('posts/'+file).replace(/\r\n/g,'\n');
  const header=src.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  if(!header)throw Error(file+' is missing YAML front matter');
  const {title,date,topic,tags=[],draft}=parse(header[1]);
  if(draft) continue;
  if(typeof title!=='string'||!title.trim()||!/^\d{4}-\d\d-\d\d$/.test(date)||!Array.isArray(tags))
    throw Error('Check title, date and tags in '+file);
  if(topic && !topics.some(t=>t[0]===topic))throw Error('Unknown topic in '+file);
  if(topic && posts.some(p=>p.topic===topic))throw Error('Duplicate topic '+topic);
  const body=src.slice(header[0].length).trim();
  if(!body)throw Error('Empty note '+file);
  const rendered=format(body);
  if(rendered.errors.length)throw Error(file+': '+rendered.errors.join('\n'));
  posts.push({title,date,topic,tags,body,...rendered,url:'/notes/'+file.slice(0,-3)+'/'});
}
posts.sort((a,b)=>b.date.localeCompare(a.date)||a.url.localeCompare(b.url));
const search = topics.map(([id,title,...refs],i)=>({
  title:plain(title),url:'/#'+id,kind:'问题 '+num(i+1),
  text:weeks.find(w=>w.topics.some(t=>t[0]===id)).title+' '+id+' '+refs.map(r=>r[0]).join(' ')
}));
for(const p of posts) search.unshift({title:plain(p.title),url:p.url,kind:p.date,text:p.tags.join(' ')+' '+p.body});
output('search.json',JSON.stringify(search));

function page(title,body,type='home',url='/'){
  const writer=type==='writer';
  const onHome=type==='home';
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(plain(title))} · ${blog}</title>
<meta name="description" content="${esc(plain(title))} · Ziang Wu 的数学推导、论文阅读与研究笔记">
${writer || type==='error'?'<meta name="robots" content="noindex,nofollow">':'<link rel="canonical" href="'+site+url+'">'}
<link rel="icon" type="image/svg+xml" href="/mark.svg">
<link rel="alternate" type="application/rss+xml" title="Ziang Wu" href="/feed.xml">
<script>try{document.documentElement.dataset.theme=localStorage.getItem('notes.theme')|| (matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch{}</script>
<link rel="stylesheet" href="/katex.min.css">
<link rel="stylesheet" href="/site.css">
<script defer src="/site.js"></script>
${writer?'<script type="importmap">{"imports":{"marked":"/marked.mjs","katex":"/katex.mjs"}}</script><script type="module" src="/write.mjs"></script>':''}
</head>
<body class="${type}" id="top">
<a class="skip" href="#main">跳到正文</a>
<header><div class="wrap bar">
<a class="brand" href="/"><img width="35" height="35" src="/mark.svg" alt="">Ziang Wu</a>
<nav>
<a href="/#reading" ${onHome?'aria-current="page"':''}>阅读目录</a>
${posts.length?'<a href="/archive/" '+(type==='archive'?'aria-current="page"':'')+'>文章</a>':''}
<span class="github">${ext('GitHub',owner)}</span>
<i></i>
<button id="find" aria-label="搜索" title="搜索  /">${icon('search')}</button>
<button id="theme" aria-label="切换明暗主题" title="切换明暗主题">${icon('moon')}${icon('sun')}</button>
</nav></div></header>
<main class="wrap" id="main">${body}</main>
<footer class="wrap"><span>© Ziang Wu</span><a href="/feed.xml">RSS</a><a href="#top">回到顶部 ${icon('top')}</a></footer>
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
  <div class="references">${refs.map(r=>ext(...r)).join('')}<a class="permalink" href="#${id}">#${num(i+1)}</a></div></details>`;
}
const home=`<div class="hero">
<div class="intro"><div class="eyebrow"><b></b>RESEARCH NOTES</div>
<h1>${series}</h1>
<p>把论文里一句 <em lang="en">“It is easy to show”</em> 展开来写。</p></div>
<img src="/flow.svg" width="440" height="216" alt="" fetchpriority="high">
</div>
${posts.length?'<section class="latest"><h2>最近文章</h2>'+posts.slice(0,3).map(row).join('')+'</section>':''}
<div class="layout" id="reading"><aside><div class="rail">
<div class="rail-title">四周目录 <span>·</span> ${topics.length} 个问题</div>
${weeks.map((w,i)=>`<a href="#week-${i+1}"><span>${num(i+1)}</span>${w.short}</a>`).join('')}
</div></aside>
<div class="weeks">${weeks.map((w,i)=>`<section id="week-${i+1}">
<div class="week-title"><h2>${w.title}</h2><span>Week ${num(i+1)}</span></div>
<div class="sources">${icon('book')}${w.materials.map(r=>ext(...r)).join('<i></i>')}</div>
${w.topics.map(question).join('')}</section>`).join('')}</div></div>`;
output('index.html',page(series,home));
if(posts.length)output('archive/index.html',page('文章',`<div class="narrow"><h1>文章</h1>${posts.map(row).join('')}</div>`,'archive','/archive/'));
for(const p of posts){
  const item=topics.find(t=>t[0]===p.topic);
  const nav=p.toc.filter(t=>t.depth<=3).map(t=>`<a class="depth-${t.depth}" href="#${t.id}">${t.text}</a>`).join('');
  const related=posts.filter(r=>p!==r&&r.tags.some(t=>p.tags.includes(t))).slice(0,4);
  const body=`<div class="layout note-layout">
  <aside><div class="rail"><a href="/${item?'#'+item[0]:'archive/'}">${icon('back')} ${item?'阅读目录':'全部文章'}</a>${nav}</div></aside>
  <article><div class="meta">${p.date}　${p.tags.map(esc).join(' · ')}</div>
  <h1>${inline(p.title)}</h1>
  <div class="prose">${p.html}</div>
  ${item?'<div class="note-refs"><h2>阅读材料</h2>'+item.slice(2).map(r=>ext(...r)).join('')+'</div>':''}
  ${related.length?'<section class="related"><h2>相关文章</h2>'+related.map(row).join('')+'</section>':''}
  </article></div>`;
  output(p.url.slice(1)+'index.html',page(p.title,body,'note',p.url));
}
output('write/index.html',page('写笔记',read('writer.html'),'writer','/write/'));
output('404.html',page('未找到页面','<div class="narrow"><h1>没有找到这篇笔记</h1><a href="/">返回阅读目录</a></div>','error'));
output('feed.xml',`<?xml version="1.0" encoding="utf-8"?><rss version="2.0"><channel><title>Ziang Wu</title><link>${site}/</link><description>数学与生成模型研究笔记</description>${posts.map(p=>`<item><title>${esc(plain(p.title))}</title><link>${site+p.url}</link><guid>${site+p.url}</guid><pubDate>${new Date(p.date+'T00:00:00Z').toUTCString()}</pubDate></item>`).join('')}</channel></rss>`);
console.log(weeks.length+' weeks, '+topics.length+' questions, '+posts.length+' published notes.');
