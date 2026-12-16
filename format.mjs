import { Marked } from 'marked';
import katex from 'katex';

export const esc = s => String(s).replace(/[&<>"']/g, c =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
const urlOK = value => /^(https?:\/\/|mailto:|#|\/(?!\/)|\.\.?\/)/i.test(value)
  || /^[\w.-]+(?:\/|$)/.test(value);
const refPattern=/\\(eqref|ref)\{([^{}\n]+)\}/g;
const validKey=/^[\p{L}\p{N}:._-]+$/u;
const safeTag=/^[\p{L}\p{N} .:,+/-]+$/u;
const blockPattern=/^ {0,3}(?:\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|(\\begin\{((?:equation|align|gather)\*?)\}[\s\S]*?\\end\{\4\}))[ \t]*(?:\n|$)/;
const inlinePattern=/^(?:\$(?![\s$])((?:\\[^\n]|[^$\\\n])+?)(?<!\s)\$(?!\$)|\\\((.+?)\\\))/;
const envPattern=/^\\begin\{((?:equation|align|gather)\*?)\}([\s\S]*?)\\end\{\1\}$/;

// Only split outer align/gather rows. A nested matrix or cases has its own row separators.
function mapRows(src,visit){
  const re=/\\begin\{[^}]+\}|\\end\{[^}]+\}|\\\\(?:\[[^\]\n]*\])?/g;
  let depth=0, pos=0, result='';
  for(const token of src.matchAll(re)){
    if(token[0].startsWith('\\begin'))depth++;
    else if(token[0].startsWith('\\end'))depth--;
    else if(depth===0){
      result+=visit(src.slice(pos,token.index))+token[0];
      pos=token.index+token[0].length;
    }
  }
  return result+visit(src.slice(pos));
}
export function formatter({preview=false}={}){
  let toc,macros,errors,labels,serial,block;
  // Collect labels from parsed Markdown tokens first. Forward references work,
  // and fenced examples or inline code cannot consume equation numbers.
  function prepare(token){
    if(token.type!=='blockMath')return;
    token.index=++block;
    token.anchors=[];
    const src=token.text.replace(/(^|[^\\])(?:\\\\)*%[^\n]*/gm,s=>s.slice(0,s.indexOf('%'))).trim();
    const env=src.match(envPattern);
    const kind=env?.[1]||'';
    const multi=/^(align|gather)/.test(kind);
    function number(row){
      if(!row.trim())return row;
      const noNumber=kind.endsWith('*')||/\\(?:notag|nonumber)\b/.test(row);
      const keys=[];
      let tag='';
      let text=row.replace(/\\(?:notag|nonumber)\b/g,'')
        .replace(/\\label\{([^{}]*)\}/g,(_,key)=>{keys.push(key.trim());return ''})
        .replace(/\\tag\{([^{}]*)\}/g,(_,value)=>{
          if(tag || !safeTag.test(value))errors.push('请为每行指定一个简单编号，如 \\tag{A.1}');
          else tag=value;
          return '';
        });
      if(!tag&&!noNumber)tag=String(++serial);
      for(const key of keys){
        if(!tag)errors.push('无编号公式不能引用：'+key);
        else if(!validKey.test(key))errors.push('标签只能含文字、数字和 : . _ -');
        else if(labels.has(key))errors.push('重复的公式标签：'+key);
        else{
          labels.set(key,tag);
          token.anchors.push('eq-'+key);
        }
      }
      return text+(tag?'\\tag{'+tag+'}':'');
    }
    token.tex=multi?'\\begin{'+kind.replace('*','')+'*}'+mapRows(env[2],number)+'\\end{'+kind.replace('*','')+'*}':number(env?env[2]:src);
  }
  function reference(type,key,math){
    key=key.trim();
    const tag=labels.get(key);
    if(!tag){errors.push('找不到公式标签：'+key);return math?'\\text{??}':'<span class="tex-error">??</span>'}
    const text=type==='eqref'?'('+tag+')':tag;
    return math?'\\href{#eq-'+key+'}{\\text{'+text+'}}':'<a class="eqref" href="#eq-'+key+'">'+esc(text)+'</a>';
  }
  function tex(src,displayMode){
    try{
      const input=src.replace(refPattern,(_,type,key)=>reference(type,key,true));
      return katex.renderToString(input,{displayMode,macros,throwOnError:true,
        trust:ctx=>ctx.command==='\\href'&&ctx.url.startsWith('#eq-')&&validKey.test(ctx.url.slice(4)),
        strict:'ignore',maxSize:50,maxExpand:1500});
    }catch(error){
      errors.push(error.message);
      return '<code class="tex-error" title="'+esc(error.message)+'">'+esc(src)+'</code>';
    }
  }
  const parser=new Marked({
    walkTokens:prepare,
    extensions:[
      {name:'blockMath',level:'block',
        start(src){return src.search(/(?:^|\n) {0,3}(?:\$\$|\\\[|\\begin\{(?:equation|align|gather)\*?\})/)},
        tokenizer(src){
          const m=blockPattern.exec(src);
          if(m)return {type:'blockMath',raw:m[0],text:(m[1]??m[2]??m[3]).trim()};
        },
        renderer(token){
          return '<div class="equation" id="formula-'+token.index+'" tabindex="0">'+
            token.anchors.map(id=>'<span class="eqanchor" id="'+id+'"></span>').join('')+
            tex(token.tex,true)+'</div>\n';
        }
      },
      {name:'inlineMath',level:'inline', start(src){return src.search(/\$|\\\(|\\(?:eqref|ref)\{/)},
        tokenizer(src){
          const m=inlinePattern.exec(src);
          if(m)return {type:'inlineMath',raw:m[0],text:(m[1]??m[2]).trim()};
          const r=/^\\(eqref|ref)\{([^{}\n]+)\}/.exec(src);
          if(r)return {type:'inlineMath',raw:r[0],ref:r[1],text:r[2]};
        },
        renderer(t){return t.ref?reference(t.ref,t.text,false):tex(t.text,false)}
      }
    ],
    renderer:{
      html(token){return esc(token.text)},
      heading({depth,tokens}){
        const text=this.parser.parseInline(tokens),id='section-'+(toc.length+1);
        toc.push({depth,text,id});
        return '<h'+depth+' id="'+id+'">'+text+'</h'+depth+'>';
      },
      link({href,tokens}){
        const label=this.parser.parseInline(tokens);
        return urlOK(href)?'<a href="'+esc(href)+'">'+label+'</a>':label;
      },
      image({href,text}){
        if(!urlOK(href)||(preview&&!/^\/assets\/[\w./-]+$/.test(href)))
          return '<span class="image-note">图片 · '+esc(text||href)+'</span>';
        return '<img loading="lazy" src="'+esc(href)+'" alt="'+esc(text)+'">';
      }
    }
  });
  return (source,inline=false)=>{
    toc=[];macros={};errors=[];labels=new Map();serial=0;block=0;
    const html=inline?parser.parseInline(source):parser.parse(source);
    return {html,toc,errors,labels};
  };
}
