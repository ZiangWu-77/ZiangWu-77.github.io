import {createServer} from 'node:http';
import {existsSync, readFileSync, statSync, watch} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve,extname,sep} from 'node:path';
const root=resolve('dist');
const types={'.html':'text/html','.xml':'application/xml','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2','.woff':'font/woff','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.avif':'image/avif','.gif':'image/gif','.pdf':'application/pdf'};
const build=()=>execFileSync(process.execPath,['build.mjs'],{stdio:'inherit'});
build();
let timer;
watch('.',{recursive:true},(event,path)=>{
  if(!path || /^(dist|node_modules|drafts|\.git)(\/|$)/.test(path))return;
  clearTimeout(timer);
  timer=setTimeout(()=>{try{build()}catch{console.error('构建失败，请检查上面的错误。')}},180);
});
const port=Number(process.env.PORT||4321);
createServer((req,res)=>{
  try{
    let path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
    if(path!==root && !path.startsWith(root+sep)) throw Error();
    if(existsSync(path)&&statSync(path).isDirectory())path=resolve(path,'index.html');
    const bytes=readFileSync(path);
    res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(bytes);
  }catch{res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});res.end('<a href="/">返回目录</a>')}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'));
