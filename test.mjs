import test from 'node:test';
import assert from 'node:assert/strict';
import {formatter} from './format.mjs';
import {topics,weeks} from './reading.mjs';
import {mkdirSync,mkdtempSync,readFileSync,cpSync,symlinkSync,rmSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';

test('four weeks with stable unique questions and valid math',()=>{
  assert.deepEqual(weeks.map(w=>w.topics.length),[4,4,3,3]);
  assert.equal(new Set(topics.map(q=>q[0])).size,14);
  const fmt=formatter();
  for(const [id,title,...refs] of topics){
    assert.match(id,/^[a-z-]+$/);
    assert.deepEqual(fmt(title,true).errors,[]);
    for(const ref of refs)assert.equal(new URL(ref[1]).protocol,'https:');
  }
});
test('inline math, alignment, equation tags, code and CJK',()=>{
  const fmt=formatter();
  const result=fmt('## 中文\n\n行内 $a_i^2$。\n\n$$\n\\begin{aligned}\na&=b\\\\\nc&=d\n\\end{aligned}\\tag{1}\n$$\n\n\x60$literal$\x60\n\n\x60\x60\x60py\nx="$code$"\n\x60\x60\x60');
  assert.deepEqual(result.errors,[]);
  assert.equal(result.toc.length,1);
  assert.equal(result.html.match(/class="katex"/g).length,2);
  assert.match(result.html,/class="equation"/);
  assert.match(result.html,/<code>\$literal\$<\/code>/);
  assert.match(result.html,/\$code\$/);
  assert.ok(fmt('$\\invalidcommand$').errors.length);
});
test('raw HTML and unsafe URL schemes cannot run in preview',()=>{
  const fmt=formatter({preview:true});
  assert.doesNotMatch(fmt('<script>alert(1)</script>\n\n[test](javascript:alert(1))\n\n![a](https://example.org/a.jpg)').html,/<script|href="javascript:|<img/i);
});
test('published posts attach to topics while drafts stay out of the public build',()=>{
  const dir=mkdtempSync(join(tmpdir(),'notes-'));
  try{
    for(const f of ['writer.html','mark.svg','format.mjs','archive.mjs','catalog.mjs','publish.mjs','site.css','write.mjs','reading.mjs','site.js']){
      cpSync(f,join(dir,f),{recursive:true,dereference:true});
    }
    symlinkSync(resolve('node_modules'),join(dir,'node_modules'),'dir');
    mkdirSync(join(dir,'posts'));
    writeFileSync(join(dir,'posts/score.md'),'---\ntitle: Test note\ndate: 2026-12-16\ntopic: score\n---\n## 一\n\n$u_t$');
    writeFileSync(join(dir,'posts/diary.md'),markdown({...note,body:'日记中有一条公式。\n\n$$x\\label{item}$$\n\n见 \\eqref{item}。'}));
    writeFileSync(join(dir,'posts/draft.md'),'---\ndraft: true\n---\nhidden');
    execFileSync(process.execPath,[resolve('build.mjs')],{cwd:dir});
    const read=f=>readFileSync(join(dir,'dist',f),'utf8');
    assert.match(read('index.html'),/href="\/notes\/score\/"/);
    assert.match(read('notes/score/index.html'),/class="katex"/);
    assert.doesNotMatch(read('search.json'),/hidden/);
    assert.match(read('feed.xml'),/Test note/);
    assert.match(read('journal/index.html'),/href="#diary-eq-item"/);
    assert.match(read('journal/index.html'),/id="diary-eq-item"/);
    assert.match(read('notes/diary/index.html'),/edit=diary/);
    assert.match(read('reading/index.html'),/href="\/notes\/score\/"/);
    assert.match(read('write/index.html'),/script-src 'self' 'sha256-/);
    assert.match(JSON.parse(read('sources/diary.json')).sha,/^[0-9a-f]{40}$/);
    assert.equal(JSON.parse(read('entries.json')).length,2);
    assert.ok(!read('entries.json').includes('hidden'));
    assert.match(read('archive/index.html'),/day|日记/);
  }finally{rmSync(dir,{recursive:true,force:true})}
});

import {connect,seal,unseal,markdown,validSlug} from './publish.mjs';
import {realDate,dayKey,matches,monthCells} from './catalog.mjs';
test('LaTeX forward refs in math and text, aligned rows, numbered blocks, nested matrices',()=>{
  const src=String.raw`先看 \eqref{eq:a}。行内 \(a+b\)，再由 $\ref{eq:b}$ 及 \ref{平方} 得到结论。
\begin{align}
a &= \begin{pmatrix} 1 \\ 2 \end{pmatrix}\label{eq:a}\\[4pt]
b &= 0\notag\\
c &= 5\label{eq:b}
\end{align}

\begin{equation*}y = z\end{equation*}

\begin{equation}
a^2+b^2=c^2\label{平方}
\end{equation}

\[
U_t = t \label{eq:t}
\]

$$
\begin{aligned} x &= 1 \\ y &= 2\end{aligned}\label{eq:xy}
$$

$$x=3\tag{A.1}\label{eq:m}$$
见 \eqref{eq:m}。`;
  const v=formatter()(src);
  assert.deepEqual(v.errors,[]);
  assert.deepEqual([...v.labels.values()],['1','2','3','4','5','A.1']);
  assert.match(v.html,/href="#eq-eq:a">\(1\)<\/a>/);
  assert.match(v.html,/href="#eq-eq:b"/);
  assert.match(v.html,/href="#eq-平方">3</);
  assert.match(v.html,/href="#eq-eq:m">\(A\.1\)<\/a>/);
  assert.equal(v.html,formatter({preview:true})(src).html);
});
test('numbering resets, code and comments do not count, invalid references are errors',()=>{
  const fmt=formatter();
  assert.equal(fmt('$$a$$\n$$b\\label{b}$$').labels.get('b'),'2');
  assert.equal(fmt('$$b\\label{b}$$').labels.get('b'),'1');
  assert.deepEqual(fmt('\x60\\eqref{absent}\x60\n\n\x60\x60\x60latex\n$$a\\label{a}$$\n\x60\x60\x60\n\n$$a %\\label{x}\n$$').errors,[]);
  assert.ok(fmt('\\eqref{missing}').errors.length);
  assert.ok(fmt('$$a\\label{a}$$\n$$b\\label{a}$$').errors.length);
  assert.ok(fmt('\\begin{align*}a&=b\\label{x}\\end{align*}').errors.length);
  assert.doesNotMatch(fmt('$$\\href{javascript:foo}{x}$$').html,/href="javascript/);
});
test('calendar handles leap day, multiple records, category, day and tag filters',()=>{
  const item={date:'2024-02-29',category:'数学',kind:'journal',tags:['微分']};
  assert.ok(!realDate('2023-02-29')&&realDate(item.date));
  assert.equal(dayKey(new Date(2024,1,29)),'2024-02-29');
  const cells=monthCells(2024,1,[item,item]);assert.equal(cells.length,29);assert.equal(cells[28].count,2);
  assert.ok(matches(item,{date:'2024-02',tag:'微分',category:'数学'}));
  assert.ok(!matches(item,{date:'2024-02-28'}));
});
const authValue='github_pat_'+'test_only';
const github=async (login,code=201)=>{
  const calls=[];
  const api=await connect(authValue,async(url,init)=>{
    calls.push([url,init]);
    assert.equal(init.headers.Authorization,'Bearer '+authValue);
    assert.equal(init.redirect,'error');assert.equal(init.credentials,'omit');
    if(url==='https://api.github.com/user')return Response.json({login});
    if(init.method==='GET')return Response.json({full_name:'ZiangWu-77/ZiangWu-77.github.io',permissions:{push:true}});
    return Response.json({commit:{sha:'c'.repeat(40)},content:{sha:'a'.repeat(40)}},{status:code});
  });
  return {api,calls};
};
const note={slug:'note-one',title:'推导',date:'2026-12-16',kind:'journal',category:'随想',tags:['数学'],body:'公式 $x_i$'};
test('one publish updates only own post on main and keeps authenticated author',async()=>{
  const {api,calls}=await github('ZiangWu-77');
  const {sha}=await api.publish(note);
  assert.equal(calls[2][0],'https://api.github.com/repos/ZiangWu-77/ZiangWu-77.github.io/contents/posts/note-one.md');
  assert.equal(calls[2][1].method,'PUT');
  const payload=JSON.parse(calls[2][1].body);
  assert.equal(payload.branch,'main');
  assert.equal(Buffer.from(payload.content,'base64').toString(),markdown(note));
  for(const key of ['sha','committer','author'])assert.ok(!(key in payload));
  await api.publish({...note,sha});assert.equal(JSON.parse(calls[3][1].body).sha,sha);
  assert.ok(!validSlug('../.github'));
  await assert.rejects(api.publish({...note,slug:'../.github'}),/路径/);
  assert.equal(calls.length,4);
});
test('fail closed on unexpected identity, expired token, permission failure, conflicting revision',async()=>{
  await assert.rejects(github('WrongUser'),/所有者/);
  await assert.rejects(connect('classic',()=>assert.fail('unexpected external request')),/细粒度/);
  for(const [code,re] of [[409,/停止覆盖/],[422,/停止覆盖/],[401,/过期/],[403,/读写权限/]]){
    const {api,calls}=await github('ZiangWu-77',code);await assert.rejects(api.publish(note),re);assert.equal(calls.length,3);
  }
});
test('optional encrypted token vault supports unlock and rejects wrong passphrase',async()=>{
  const pass='example passphrase';
  const saved=await seal(authValue,pass);
  assert.ok(!saved.includes(authValue));
  assert.equal(await unseal(saved,pass),authValue);
  await assert.rejects(unseal(saved,'something else'),/不匹配/);
});
