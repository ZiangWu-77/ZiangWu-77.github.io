import { Marked } from 'marked';
import katex from 'katex';

export const esc = s => String(s).replace(/[&<>"']/g, c =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
const urlOK = value => /^(https?:\/\/|mailto:|#|\/(?!\/)|\.\.?\/)/i.test(value)
  || /^[\w.-]+(?:\/|$)/.test(value);

// Tokenize math before Markdown can interpret subscripts, alignment or escapes.
export function formatter({ preview = false } = {}) {
  let toc = [], macros = {}, errors = [];
  function tex(src, displayMode) {
    try {
      return katex.renderToString(src, { displayMode, macros, throwOnError:true,
        trust:false, strict:'ignore', maxSize:50, maxExpand:1500 });
    } catch (error) {
      errors.push(error.message);
      return '<code class="tex-error" title="'+esc(error.message)+'">'+esc(src)+'</code>';
    }
  }
  const math = (level, re) => ({
    name: level+'Math', level, start(src) {
      return src.indexOf(level === 'block' ? '$$' : '$');
    },
    tokenizer(src) {
      const match = re.exec(src);
      if (match) return {type:this.name || level+'Math', raw:match[0], text:match[1].trim()};
    },
    renderer(token) {
      const block = level === 'block';
      const value = tex(token.text, block);
      return block ? '<div class="equation" tabindex="0">'+value+'</div>\n' : value;
    }
  });
  const parser = new Marked({
    extensions:[
      math('block', /^ {0,3}\$\$([\s\S]+?)\$\$[ \t]*(?:\n|$)/),
      math('inline', /^\$(?![\s$])((?:\\[^\n]|[^$\\\n])+?)(?<!\s)\$(?!\$)/)
    ],
    renderer:{
      html(token) { return esc(token.text); },
      heading({depth,tokens}) {
        const text = this.parser.parseInline(tokens);
        const id = 'section-'+(toc.length+1);
        toc.push({depth,text,id});
        return '<h'+depth+' id="'+id+'">'+text+'</h'+depth+'>';
      },
      link({href,tokens}) {
        const label=this.parser.parseInline(tokens);
        return urlOK(href) ? '<a href="'+esc(href)+'">'+label+'</a>' : label;
      },
      image({href,text}) {
        if (!urlOK(href) || (preview && !/^\/assets\/[\w./-]+$/.test(href)))
          return '<span class="image-note">图片 · '+esc(text || href)+'</span>';
        return '<img loading="lazy" src="'+esc(href)+'" alt="'+esc(text)+'">';
      }
    }
  });
  return (source, inline=false) => {
    toc=[]; macros={}; errors=[];
    const html=inline ? parser.parseInline(source) : parser.parse(source);
    return {html,toc,errors};
  };
}
