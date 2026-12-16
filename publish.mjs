// All credentialed traffic is sent only to GitHub, only for this repository.
const owner='ZiangWu-77';
const repo='/repos/'+owner+'/ZiangWu-77.github.io';
export const validSlug=s=>typeof s==='string' && /^[a-z0-9][a-z0-9-]{0,119}$/.test(s);
const utf8=new TextEncoder();
const encode=bytes=>{
  let str='';
  for(let n=0;n<bytes.length;n+=8192)str+=String.fromCharCode(...bytes.subarray(n,n+8192));
  return btoa(str);
};
const decode=str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0));

async function keyFor(pass,salt){
  const material=await crypto.subtle.importKey('raw',utf8.encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,
    {name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export async function seal(token,pass){
  if(pass.length<10)throw Error('本机口令请至少使用 10 个字符。');
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyFor(pass,salt),utf8.encode(token));
  return JSON.stringify({version:1,salt:encode(salt),iv:encode(iv),data:encode(new Uint8Array(data))});
}
export async function unseal(record,pass){
  try{
    const {salt,iv,data}=JSON.parse(record);
    return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(iv)},
      await keyFor(pass,decode(salt)),decode(data)));
  }catch{throw Error('本机口令不匹配。也可以移除本机凭据，再用新令牌登录。')}
}
export function markdown(note){
  const header={title:note.title,date:note.date,kind:note.kind,category:note.category,
    ...(note.topic?{topic:note.topic}:{}),tags:note.tags};
  return ['---',...Object.entries(header).map(([key,value])=>key+': '+JSON.stringify(value)),
    '---','',note.body.trim(),''].join('\n');
}
export async function connect(token,request=fetch){
  if(!/^github_pat_[A-Za-z0-9_]+$/.test(token))throw Error('只支持 GitHub 细粒度令牌，请检查是否复制完整。');
  async function call(path,payload){
    const headers={Authorization:'Bearer '+token,Accept:'application/vnd.github+json',
      'X-GitHub-Api-Version':'2022-11-28'};
    if(payload)headers['Content-Type']='application/json';
    let res;
    try{
      res=await request('https://api.github.com'+path,{method:payload?'PUT':'GET',headers,
        credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
        signal:AbortSignal.timeout(30000),body:payload?JSON.stringify(payload):undefined});
    }catch{
      throw Error(payload?'连接中断，提交结果未知。请先查看仓库记录，草稿已保留。':'无法连接 GitHub，请检查网络。');
    }
    if(res.status===401)throw Error('令牌无效或已过期，请重新登录。');
    if(res.status===409||res.status===422)throw Error('远端文件已变化或同名文件已存在。已停止覆盖，请下载草稿，刷新后对照最新版本。');
    if(res.status===403||res.status===404)throw Error('无法访问博客仓库。请检查令牌的仓库范围和 Contents 读写权限，或稍后重试。');
    if(!res.ok)throw Error('GitHub 返回 '+res.status+'。请检查远端记录后再试。');
    return res.json();
  }
  const user=await call('/user');
  if(user.login!==owner)throw Error('仅限博客所有者 '+owner+' 登录。');
  const info=await call(repo);
  if(info.full_name.toLowerCase()!==repo.slice(7).toLowerCase()||!info.permissions?.push)
    throw Error('该账号无权向博客仓库提交。');
  return {login:owner,async publish(note){
    if(!validSlug(note.slug))throw Error('文章路径无效。');
    if(note.sha&&!/^[a-f0-9]{40}$/.test(note.sha))throw Error('文章版本无效。');
    const bytes=utf8.encode(markdown(note));
    if(bytes.length>950000)throw Error('文章超过在线编辑器的大小限制，请拆分后重试。');
    const result=await call(repo+'/contents/posts/'+note.slug+'.md',{
      message:(note.sha?'更新':'发布')+' · '+note.title.replace(/[\r\n]/g,' ').slice(0,100),
      branch:'main',content:encode(bytes),...(note.sha?{sha:note.sha}:{})
    });
    return {sha:result.content.sha,commit:result.commit.sha};
  }};
}
