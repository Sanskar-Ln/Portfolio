import {chapterKeys} from './story-data.js?v=29.1';
import {clamp,smooth,viewAt,viewDistance,stops,END,OVERVIEW_TIME} from './journey.js';
export const memories=[
  {id:'wide',title:'The wider view',u:.763,v:.60,file:'mountains-wide-original.jpeg',alt:'A broad snowy mountain range behind a darker foreground ridge, beneath a blue sky.',description:'Snowy peaks, a darker ridge, and a little room to take it all in.'},
  {id:'closer',title:'A closer look',u:.845,v:.486,file:'mountains-mid-original.jpeg',alt:'A central snow-covered peak above horizontal bands of clouds and darker mountain ridges.',description:'A snow-covered summit, framed by clouds and the ridges below.'},
  {id:'detail',title:'The detail',u:.917,v:.57,file:'mountains-detail-original.jpeg',alt:'A closer study of a rugged snow-covered peak against a darker sky and clouds.',description:'The shapes, shadows, and texture of a rugged snowy peak.'}
];
export function nearestTime(pose,hint=OVERVIEW_TIME){
  let best=clamp(hint,1,END),score=Infinity;
  for(let time=1.4;time<=END;time+=.025){
    const d=viewDistance(pose,viewAt(time))+Math.abs(time-hint)*.002;
    if(d<score){score=d;best=time;}
  }
  return best;
}
// Continue from the exact interrupted pose; blend back into the guide over scroll distance.
export function resumeView(time,anchor,reduced=false){
  const view=viewAt(time,reduced);if(!anchor)return view;
  const weight=1-smooth(Math.abs(time-anchor.time)/1.2),base=viewAt(anchor.time,reduced);
  for(const key of ['yaw','pitch','magnification'])view[key]+=(anchor.view[key]-base[key])*weight;
  view.magnification=Math.max(1,view.magnification);return view;
}
export function routeAtTime(time){
  if(time<1)return 'start';
  const stop=stops.find(s=>time>=s.start-.15&&time<=s.end+.15);
  return stop?.id||'range';
}
export function parseRoute(hash){
  const [raw,detail,chapterKey]=hash.replace(/^#/,'').split('/'),aliases={lookout:'photography',album:'experience',frames:'work'};
  const id=aliases[raw]||raw||'start',stop=stops.find(s=>s.id===id);
  const photo=memories.findIndex(m=>m.id===detail);
  const requestedChapter=id==='work'&&chapterKey==='loan-analysis'?'credit-profiles':chapterKey;
  const chapter=stop&&detail==='scroll'?(chapterKeys[id].includes(requestedChapter)?requestedChapter:'intro'):null;
  return {id:stop?.id||(['start','range','collection'].includes(id)?id:'start'),time:chapter?stop.end:stop?.time||(id==='start'?0:OVERVIEW_TIME),photo,chapter,story:id==='photography'&&detail==='sheet'?'photos':id==='photography'&&photo>=0?'photos':detail==='story'?stop?.kind:null};
}
