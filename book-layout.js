// Each spread owns two pages; the right page becomes the turning leaf's front,
// and the next spread's left page becomes its reverse side.
export function pairBookPages(chapters,single=false){
 const pages=[],spreads=[];
 for(const chapter of chapters){
  const entries=[...chapter.pages];
  if(!single&&entries.length%2)entries.push(null);
  for(let i=0;i<entries.length;i+=single?1:2)spreads.push({key:chapter.key,left:pages.length+i,right:pages.length+i+(single?0:1)});
  pages.push(...entries.map(page=>({key:chapter.key,page})));
 }
 return {pages,spreads};
}
export function turningFaces(spreads,index,single=false){
 const current=spreads[index],next=spreads[index+1];
 return current&&next?{front:current.right,back:single?next.right:next.left}:null;
}
