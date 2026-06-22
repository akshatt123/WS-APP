const UA="Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/120 Safari/537.36";
let all=[];
for(let p=1;p<=6;p++){const r=await fetch(`https://www.westside.com/collections.json?limit=250&page=${p}`,{headers:{"User-Agent":UA}});const d=await r.json();if(!d.collections?.length)break;all=all.concat(d.collections);}
const fs=await import('fs');
fs.writeFileSync('_cols.txt', all.map(c=>c.handle+' | '+c.title).join('\n'));
console.log('saved',all.length,'collections');
