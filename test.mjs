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
    for(const f of ['writer.html','mark.svg','format.mjs','site.css','write.mjs','reading.mjs','site.js']){
      cpSync(f,join(dir,f),{recursive:true,dereference:true});
    }
    symlinkSync(resolve('node_modules'),join(dir,'node_modules'),'dir');
    mkdirSync(join(dir,'posts'));
    writeFileSync(join(dir,'posts/score.md'),'---\ntitle: Test note\ndate: 2026-12-16\ntopic: score\n---\n## 一\n\n$u_t$');
    writeFileSync(join(dir,'posts/draft.md'),'---\ndraft: true\n---\nhidden');
    execFileSync(process.execPath,[resolve('build.mjs')],{cwd:dir});
    const read=f=>readFileSync(join(dir,'dist',f),'utf8');
    assert.match(read('index.html'),/href="\/notes\/score\/"/);
    assert.match(read('notes/score/index.html'),/class="katex"/);
    assert.doesNotMatch(read('search.json'),/hidden/);
    assert.match(read('feed.xml'),/Test note/);
  }finally{rmSync(dir,{recursive:true,force:true})}
});
