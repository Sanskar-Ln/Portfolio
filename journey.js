export const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const END = 12;
export const OVERVIEW_TIME = 1.4;
export const ARC_X = 2.16;
export const ARC_Y = 1.08;
export const overview = { yaw: .07, pitch: -.085, magnification: 1 };
export const stops = [
  { id:'about', time:3, start:2.6, end:3.4, u:.211, v:.501, name:'About me', title:'An eye for light.\nA mind for systems.', brief:'I’m Sanskar. A Senior Software Engineer in fintech, and a photographer drawn to nature, travel, and the details worth noticing.', action:'A little about me', kind:'about', magnification:1.38 },
  { id:'experience', time:5.4, start:5, end:5.8, u:.501, v:.502, name:'Experience', title:'Every step leaves a story.', brief:'From my first engineering role to building reliable financial systems. Open the album to follow the experiences that shaped my work.', action:'Open the album', kind:'album', magnification:1.42 },
  { id:'work', time:7.8, start:7.4, end:8.2, u:.691, v:.539, name:'Selected work', title:'Things I’ve built.', brief:'Credit profiles, lending workflows, and a marketplace. Three projects, and the thinking behind them.', action:'Explore the work', kind:'projects', magnification:1.48 },
  { id:'photography', time:10.2, start:9.8, end:10.6, u:.845, v:.486, name:'Photography', title:'First, the light.', brief:'A wide view, a closer look, and the detail. Find three frames in the landscape, or open the contact sheet.', action:'Open the contact sheet', kind:'photos', magnification:1.38 }
];
export function peakView(stop) {
  return { yaw:(stop.u-.5)*ARC_X-.035, pitch:(.5-stop.v)*ARC_Y-.075, magnification:stop.magnification };
}
function blend(a,b,t) {return {yaw:mix(a.yaw,b.yaw,t),pitch:mix(a.pitch,b.pitch,t),magnification:mix(a.magnification,b.magnification,t)};}
// Pull back first, pan across the SAME range, then approach the selected peak.
export function betweenViews(a,b,progress) {
  const t=clamp(progress);
  if(t<.28) return {...a,magnification:mix(a.magnification,1,smooth(t/.28))};
  if(t<.72) return {...blend(a,b,smooth((t-.28)/.44)),magnification:1};
  return {...b,magnification:mix(1,b.magnification,smooth((t-.72)/.28))};
}
export function viewAt(time,reduced=false) {
  const t=clamp(time,0,END);
  if(t<=1.6)return {...overview};
  if(reduced){
    const stop=stops.find(s=>t>=s.start-.3&&t<=s.end+.3);
    return stop?peakView(stop):{...overview};
  }
  let previous=overview, previousEnd=1.6;
  for(const stop of stops){
    const next=peakView(stop);
    if(t<stop.start)return betweenViews(previous,next,(t-previousEnd)/(stop.start-previousEnd));
    if(t<=stop.end)return next;
    previous=next;previousEnd=stop.end;
  }
  return betweenViews(previous,overview,(t-previousEnd)/(11.8-previousEnd));
}
export function viewDistance(a,b) {return Math.abs(a.yaw-b.yaw)+Math.abs(a.pitch-b.pitch)+Math.abs(a.magnification-b.magnification);}
// A bounded lens composition keeps the panorama edges outside every viewport.
export function frameView(view,aspect,zoom=1){
  const baseFov=Math.min(56*Math.PI/180,2*Math.atan(Math.tan(51*Math.PI/180)/aspect));
  const halfV=Math.atan(Math.tan(baseFov/2)/(view.magnification*zoom));
  const pitchLimit=Math.max(0,ARC_Y/2-halfV-.018);
  const pitch=clamp(view.pitch,-pitchLimit,pitchLimit);
  const halfH=Math.atan2(Math.tan(halfV)*aspect,Math.cos(pitch)-Math.tan(halfV)*Math.abs(Math.sin(pitch)));
  const yawLimit=Math.max(0,ARC_X/2-halfH-.018);
  return {yaw:clamp(view.yaw,-yawLimit,yawLimit),pitch,fov:halfV*360/Math.PI};
}
export function stopAt(time) {return stops.findIndex(s=>time>=s.start&&time<=s.end);}
export function stopWeight(time,stop){return smooth((time-(stop.start-.22))/.22)*(1-smooth((time-stop.end)/.22));}
// Progress is only for the document indicator; the viewer never walks a route.
export function routeAt(time){return clamp((time-1)/(END-1));}
