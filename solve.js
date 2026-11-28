export function run(input) {
  if (typeof input?.old !== 'string' || typeof input.new !== 'string') throw new TypeError('Expected two strings');
  const lines = s => s.match(/[^\n]*\n|[^\n]+$/g) ?? [];
  const a = lines(input.old), b = lines(input.new);
  const n = a.length, m = b.length;
  let start = 0, xEnd = n, yEnd = m;
  while (start < n && start < m && a[start] === b[start]) start++;
  while (xEnd > start && yEnd > start && a[xEnd-1] === b[yEnd-1]) { xEnd--; yEnd--; }
  const xLen = xEnd-start, yLen = yEnd-start;
  const changes = [];
  let deleted = 0, inserted = 0;
  if (xLen || yLen) {
    const edits = trace(a,b,start,xLen,yLen);
    for (let i=edits.length-1; i>=0; i--) {
      const [x,y,del,ins] = edits[i];
      const last = changes.at(-1);
      if (last && last[0]+last[2]===x && last[1]+last[3]===y) {
        last[2]+=del; last[3]+=ins;
      } else changes.push([x,y,del,ins]);
      deleted+=del; inserted+=ins;
    }
  }
  const hunks = [];
  for (let lo=0,hi; lo<changes.length; lo=hi) {
    hi=lo+1;
    while (hi<changes.length && changes[hi][0]-changes[hi-1][0]-changes[hi-1][2]<=6) hi++;
    const [x,y]=changes[lo];
    const [xe,ye,d,i]=changes[hi-1];
    const before=Math.min(3,x), after=Math.min(3,n-xe-d);
    let cursor=x-before;
    hunks.push(`@ ${cursor+1} ${xe+d+after-cursor} ${y-before+1} ${ye+i+after-y+before}\n`);
    for (let j=lo;j<hi;j++) {
      const [p,q,del,ins]=changes[j];
      while(cursor<p) hunks.push(render('=',a[cursor++]));
      for(let z=0;z<del;z++) hunks.push(render('-',a[p+z]));
      for(let z=0;z<ins;z++) hunks.push(render('+',b[q+z]));
      cursor=p+del;
    }
    while(cursor<xe+d+after) hunks.push(render('=',a[cursor++]));
  }
  let count=0;
  for(let j=0;j<changes.length;j++) if(!j || changes[j][0]-changes[j-1][0]-changes[j-1][2]>6) count++;
  return `makefun-diff/1 old=${n} new=${m} hunks=${count} deleted=${deleted} inserted=${inserted}\n`+hunks.join('');
}

function render(op,line) {
  return op+line+(line.endsWith('\n') ? '' : '\n%\n');
}

function trace(a,b,start,n,m) {
  if (!n || !m) return [[start,start,n,m]];
  const limit=n+m, offset=limit+1;
  const frontier=new Int32Array(2*limit+3).fill(-1);
  const layers=[];
  frontier[offset]=0;
  for(let d=1;d<=limit;d++) {
    const layer=new Int32Array(d+1);
    layers.push(layer);
    for(let k=-d,j=0;k<=d;k+=2,j++) {
      const index=offset+k, left=frontier[index-1], right=frontier[index+1];
      const del=left>=0 && left<n ? left+1 : -1;
      const ins=right>=0 && right-k-1<m ? right : -1;
      if(del<0 && ins<0) { frontier[index]=-1; continue; }
      const remove=del>=ins;
      let x=remove?del:ins, y=x-k;
      layer[j]=remove?x+1:-(x+1);
      while(x<n && y<m && a[start+x]===b[start+y]) { x++; y++; }
      if(x===n && y===m) {
        const result=[];
        for(let depth=d;depth>0;depth--) {
          const step=layers[depth-1][(k+depth)/2];
          const old=Math.abs(step)-1, next=old-k;
          if(step>0) { result.push([start+old-1,start+next,1,0]); k--; }
          else { result.push([start+old,start+next-1,0,1]); k++; }
        }
        return result;
      }
      frontier[index]=x;
    }
    frontier[offset-d+1]=-1;
    frontier[offset+d-1]=-1;
  }
  throw new Error('No edit path');
}
