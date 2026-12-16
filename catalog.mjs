export const categories=['数学推导','论文阅读','实验记录','工程实践','随想'];
export function dayKey(d=new Date()){
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
export function realDate(s){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
  const d=new Date(s+'T00:00:00Z');
  return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;
}
export function matches(p,filter){
  return (!filter.date||p.date.startsWith(filter.date))&&
    (!filter.category||p.category===filter.category)&&
    (!filter.kind||p.kind===filter.kind)&&(!filter.tag||p.tags.includes(filter.tag));
}
export function monthCells(year,month,items){
  const start=(new Date(year,month,1).getDay()+6)%7;
  return Array.from({length:new Date(year,month+1,0).getDate()},(_,i)=>{
    const day=dayKey(new Date(year,month,i+1));
    return {day,n:i+1,col:i===0?start+1:null,count:items.filter(x=>x.date===day).length};
  });
}
export const kindName={journal:'日记',article:'文章',series:'专题'};
export const repoURL='https://github.com/ZiangWu-77/ZiangWu-77.github.io';
export const seriesItem={kind:'series',title:'生成模型的数学笔记',date:'2026-12-16',
  category:'论文阅读',url:'/reading/',tags:['生成模型','SDE','流匹配'],slug:'',topic:''};
