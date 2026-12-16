// A projection of a particle cloud contracting onto a spiral. Fixed seed for reproducibility.
export function plate() {
  let seed=1674;
  function random(){seed=seed*16807%2147483647;return seed/2147483647}
  const normal=()=>Math.sqrt(-2*Math.log(random()))*Math.cos(6.283*random());
  const f=n=>Number(n.toFixed(2));
  let curves='', dots='';
  const p=(t,u)=>{
    const a=1.5+u*7.6, r=9+u*71;
    const w=t*t*(3-2*t);
    return [58+302*t+w*r*Math.cos(a)*.87,
      108+(u-.5)*107*(1-w)+w*r*Math.sin(a)+
      Math.sin(t*6.283)*(26+12*Math.cos(6*u)) - 17*Math.sin(t*3.14)*Math.sin(6*u)]
  };
  for(let i=0;i<61;i++){
    const u=(i+.3)/61;
    let path='';
    for(let j=0;j<70;j++){
      const [x,y]=p(j/69,u);
      path+=(j?'L':'M')+f(x)+' '+f(y);
    }
    curves+='<path d="'+path+'" opacity="'+f(.11+random()*.33)+'"/>';
  }
  for(let i=0;i<3600;i++){
    const a=random(), t=a<.30 ? 0 : a>.77 ? 1 : random(), u=random();
    const [x,y]=p(t,u);
    const dx=t===0 ? 19 : t===1? 2 : 4;
    const dy=t===0 ? 20 : 1.3+14*(1-t)**4;
    const X=x+dx*normal(), Y=y+dy*normal();
    if (X<0||Y<3||Y>213)continue;
    dots+='<circle cx="'+f(X)+'" cy="'+f(Y)+'" r="'+f(.35+.85*random()**2)+'" opacity="'+f(.17+.8*random())+'"/>';
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 216"><g stroke="#2956cc" stroke-width=".58" fill="none">'+curves+'</g><g fill="#1945b8">'+dots+'</g></svg>';
}
