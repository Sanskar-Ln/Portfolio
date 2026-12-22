import {clamp,END} from './journey.js';

export const PHOTO_PAUSE=10.6;

// Insert real document space without stretching the camera's earlier journey.
export function createScrollLayout(baseRange,content,viewportHeight){
  const base=Math.max(1,baseRange);
  const entries=Array.isArray(content)?content:[{id:'photography',time:PHOTO_PAUSE,height:content}];
  let inserted=0;
  const chapters=[...entries].sort((a,b)=>a.time-b.time).map(entry=>{
    const length=Math.max(0,entry.height)+Math.max(1,viewportHeight);
    const start=base*entry.time/END+inserted;inserted+=length;
    return {id:entry.id,time:entry.time,start,end:start+length,length};
  });
  return {base,chapters,total:base+inserted,...(!Array.isArray(content)?chapters[0]:{})};
}
export function cameraTimeAt(y,layout){
  const position=clamp(y,0,layout.total);
  let inserted=0;
  for(const chapter of layout.chapters){
    if(position<chapter.start)break;
    if(position<=chapter.end)return chapter.time;
    inserted+=chapter.length;
  }
  return (position-inserted)/layout.base*END;
}
export function scrollAtTime(time,layout){
  const position=clamp(time,0,END)/END*layout.base;
  return position+layout.chapters.reduce((length,chapter)=>length+(time>chapter.time?chapter.length:0),0);
}
export function chapterPosition(y,anchors,end){
  if(!anchors.length||y<anchors[0].y||y>=end)return null;
  let index=anchors.length-1;
  // Browsers round scroll positions to pixels; reflow can leave an anchor fractional.
  while(index>0&&y+.75<anchors[index].y)index--;
  const from=anchors[index],to=anchors[index+1]?.y??end;
  return {key:from.key,progress:clamp((y-from.y)/Math.max(1,to-from.y))};
}
export function chapterScroll(position,anchors,end){
  const index=anchors.findIndex(a=>a.key===position?.key);
  if(index<0)return null;
  const from=anchors[index],to=anchors[index+1]?.y??end;
  return from.y+clamp(Number(position.progress)||0)*Math.max(1,to-from.y);
}
