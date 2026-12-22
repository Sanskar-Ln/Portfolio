import {clamp,smooth} from './journey.js';

// Native scroll distance gives long pages their full reading space before a turn.
export function createObjectTimeline(pages,viewportHeight){
  const height=Math.max(240,viewportHeight),cover=height*.95,turn=Math.max(220,height*.52),hold=Math.max(260,height*.65);
  let cursor=cover;
  const leaves=pages.map((page,index)=>{
    const overflow=Math.max(0,page.height-height),read=hold+overflow;
    const leaf={key:page.key,start:cursor,readEnd:cursor+read,end:cursor+read+(index<pages.length-1?turn:0),overflow};
    cursor=leaf.end;return leaf;
  });
  return {height,cover,turn,hold,leaves,closingStart:cursor,closing:height*.6,length:cursor+height*.6};
}

export function objectPoseAt(position,timeline,reduced=false){
  const y=clamp(position,0,timeline.length);
  if(y<timeline.cover){
    const opening=smooth((y/timeline.cover-.2)/.8);
    return {index:0,next:-1,read:0,turn:0,cover:reduced?(opening>.5?1:0):opening,phase:opening===0?'closed':'opening'};
  }
  if(y>=timeline.closingStart){
    const closing=smooth((y-timeline.closingStart)/timeline.closing);
    return {index:timeline.leaves.length-1,next:-1,read:1,turn:0,cover:reduced?(closing>.5?0:1):1-closing,phase:'closing'};
  }
  let index=timeline.leaves.findIndex(leaf=>y<leaf.end);
  if(index<0)index=timeline.leaves.length-1;
  const leaf=timeline.leaves[index];
  const read=leaf.overflow?clamp((y-leaf.start-timeline.hold*.3)/leaf.overflow):0;
  const turn=leaf.end>leaf.readEnd?smooth((y-leaf.readEnd)/(leaf.end-leaf.readEnd)):0;
  if(reduced&&turn>.5)return {index:index+1,next:-1,read:0,turn:0,cover:1,phase:'reading'};
  return {index,next:turn>0?index+1:-1,read,turn:reduced?0:turn,cover:1,phase:turn>0&&!reduced?'turning':'reading'};
}
