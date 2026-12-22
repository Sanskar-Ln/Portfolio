import {pages,projects,profile,photography} from './story-data.js?v=29.1';
import {clamp,smooth,mix,END,OVERVIEW_TIME,overview,stops,routeAt,stopAt,stopWeight,viewAt,betweenViews,viewDistance,frameView,ARC_X,ARC_Y} from './journey.js?v=29.1';
import {pickupAt} from './pickup-motion.js';
import {createScrollLayout,cameraTimeAt,scrollAtTime} from './scroll-layout.js?v=29.1';
import {createPortfolioStories} from './portfolio-stories.js?v=29.1-endpaper';
import {memories,nearestTime,resumeView,routeAtTime,parseRoute} from './navigation.js?v=29.1';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
$$('[data-profile]').forEach(node=>{node.textContent=profile[node.dataset.profile];});
$$('[data-photography]').forEach(node=>{node.textContent=photography[node.dataset.photography];});
const stage=$('#stage'),journey=$('#journey'),media=matchMedia('(prefers-reduced-motion: reduce)');
let savedPreference;try{savedPreference=localStorage.getItem('finding-frame-motion-v2');}catch{}
let reduced=savedPreference==='reduced'||(savedPreference!=='full'&&media.matches);
let world=null,targetTime=0,currentTime=0,zoom=1,drawnZoom=1,drawnView={...overview},heldView=null,manualView=null,resumeAnchor=null;
let layout=null,chapterReading=false,pageY=0;
let range=1,frameId=0,previousFrame=0,travelId=0,directTrip=null,activeStop=-2,activeModal=null;
let returnFocus=null,savedY=0,contextLost=false,mapOpen=false,lookMode=false,selectedMemory=-1,drag=null,restoring=false,routeTimer=0,ambientClock=0,lastRender=0,lastRouteKey='';
let uiDirty=true,pendingViewSave=false,pendingMemoryFocus=false;let configuringPhoto=false;let photoMode='sheet';const visited=new Set(),seen=new Set();
try{JSON.parse(localStorage.getItem('finding-frame-seen-v1')||'[]').filter(id=>memories.some(m=>m.id===id)).forEach(id=>seen.add(id));}catch{}
const stories=createPortfolioStories({onSeek:seekChapter,onInspect:(index,trigger)=>openDialog('photos',trigger,{photoIndex:index,sheet:false}),onNext:id=>focusPeak(stops.find(s=>s.id===id).time)});
for(const selector of ['.site-header','#peak-map','.travel-hud'])journey.append($(selector));
if('scrollRestoration' in history)history.scrollRestoration='manual';
stops.forEach((stop,i)=>{
 const number=String(i+1).padStart(2,'0'),marker=document.createElement('button');marker.type='button';marker.id=`peak-${stop.id}`;marker.dataset.destination=stop.id;marker.className='peak-marker';marker.hidden=true;
 marker.setAttribute('aria-label',`Focus on the ${stop.name} peak`);marker.innerHTML=`<span class="peak-label"><small>${number}</small>${stop.name}</span><span class="marker-stem"></span><span class="marker-dot"></span>`;$('#world-markers').append(marker);
 const item=document.createElement('button');item.type='button';item.dataset.destination=stop.id;item.className='peak-option';item.innerHTML=`<span>${number}</span>${stop.name}<span aria-hidden="true">↗</span>`;$('#peak-list').append(item);
});
memories.forEach((m,i)=>{
 const marker=document.createElement('button');marker.type='button';marker.id=`memory-${m.id}`;marker.className='memory-marker';marker.dataset.memory=i;marker.hidden=true;marker.setAttribute('aria-label',`Focus on ${m.title.toLowerCase()}`);marker.innerHTML=`<span class="memory-number">0${i+1}</span><span class="memory-label">${m.title}</span>`;$('#memory-markers').append(marker);
 const card=document.createElement('button');card.type='button';card.className='contact-print';card.dataset.print=i;card.innerHTML=`<span class="print-image"><img src="assets/${m.file}" alt="" width="1280" height="960" loading="lazy"></span><span class="print-caption"><small>FRAME 0${i+1}</small><strong>${m.title}</strong><span class="print-seen"></span></span>`;$('#contact-prints').append(card);
});
const markers=$$('#world-markers button'),memoryMarkers=$$('#memory-markers button');
function setVisible(el,visible,opacity=1){el.hidden=!visible;el.inert=!visible;if(visible)el.style.opacity=opacity;}
function requestFrame(dirty=true){if(dirty)uiDirty=true;if(!frameId&&!document.hidden)frameId=requestAnimationFrame(frame);}
function measure(preserve=true){
 const time=targetTime,position=stories.capture(activeModal?savedY:scrollY),height=stage.clientHeight;
 const base=Math.max(1,$('#scroll-measure').offsetHeight-height);
 layout=createScrollLayout(base,stories.sizes(height),height);range=layout.total;
 journey.style.height=`${range+height}px`;stories.measure(layout,height);world?.resize(stage.clientWidth,height);
 const y=position?stories.restore(position):scrollAtTime(time,layout);
 if(activeModal)savedY=y;else if(preserve){pageY=y;window.scrollTo({top:y,behavior:'instant'});}requestFrame();
}
function routeForScroll(y=activeModal?savedY:scrollY){const chapter=stories.capture(y);return chapter?`#${chapter.id}/scroll${chapter.key==='intro'?'':'/'+chapter.key}`:`#${routeAtTime(cameraTimeAt(y,layout))}`;}
function seekChapter(id,key,keyboard=false){
 cancelTravel(false);dismissModal();setMap(false);setLooking(false);heldView=manualView=resumeAnchor=null;selectedMemory=-1;pendingViewSave=false;
 const to=stories.target(id,key);writeRoute(`#${id}/scroll${key==='intro'?'':'/'+key}`,true,{time:stops.find(s=>s.id===id).end,chapter:stories.capture(to),memory:-1,manual:false,look:false});
 travelToY(to,reduced?0:650,()=>{if(keyboard)stories.focus(id,key);});requestFrame();
}
function travelToY(to,duration=0,onFinish=null){
 const from=scrollY,start=performance.now();
 if(!duration||reduced){window.scrollTo({top:to,behavior:'instant'});readScroll();onFinish?.();return;}
 function step(now){const p=clamp((now-start)/duration);window.scrollTo({top:mix(from,to,smooth(p)),behavior:'instant'});readScroll();if(p<1)travelId=requestAnimationFrame(step);else{travelId=0;onFinish?.();}}
 travelId=requestAnimationFrame(step);
}
function setMap(open){mapOpen=open;$('#peak-map').hidden=!open;$('#map-toggle').setAttribute('aria-expanded',String(open));requestFrame();}
function setLooking(value){lookMode=value;stage.classList.toggle('free-look',value);$('#look-toggle').setAttribute('aria-expanded',String(value));$('#look-toggle').textContent=value?'Done looking':'Look around';$('#look-pad').hidden=!value;requestFrame();}
function bounded(view){const p=frameView(view,stage.clientWidth/stage.clientHeight,zoom);return {...view,yaw:p.yaw,pitch:p.pitch};}
function placeAt(time){currentTime=targetTime=clamp(time,0,END);pageY=scrollAtTime(time,layout);window.scrollTo({top:pageY,behavior:'instant'});}
function cancelTravel(preserve=true){
 const travelling=!!travelId;cancelAnimationFrame(travelId);travelId=0;
 if(travelling&&preserve&&!directTrip){currentTime=targetTime=cameraTimeAt(scrollY,layout);heldView={...drawnView};}
 if(directTrip&&preserve){const pose={...drawnView};const time=nearestTime(pose,currentTime);placeAt(time);resumeAnchor={time,view:pose};heldView=pose;manualView=null;}
 directTrip=null;requestFrame();
}
function readScroll(){
 if(activeModal||!layout)return;const next=cameraTimeAt(scrollY,layout);
 if(Math.abs(scrollY-pageY)>.5||Math.abs(next-targetTime)>.002){
  pageY=scrollY;
  if(heldView||manualView){resumeAnchor={time:currentTime,view:{...drawnView}};heldView=manualView=null;selectedMemory=-1;setLooking(false);}
  targetTime=next;clearTimeout(routeTimer);routeTimer=setTimeout(()=>{if(!directTrip&&!activeModal)writeRoute(routeForScroll(),false);},220);
 }
 requestFrame();
}
function syncMotion(){cancelTravel();document.documentElement.classList.toggle('reduced-motion',reduced);$('#motion-toggle').setAttribute('aria-pressed',String(reduced));$('#motion-toggle span').textContent=reduced?'on':'off';requestFrame();}
function snapshot(){return {localPortfolio:true,chapter:stories.capture(activeModal?savedY:scrollY),time:currentTime,view:{...drawnView},zoom,manual:!!manualView,memory:selectedMemory,look:lookMode,focusId:document.activeElement?.id||'',photo:typeof photo==='number'?photo:0,sheet:photoMode==='sheet'};}
function writeRoute(hash,push=false,extra={}){
 if(restoring)return;lastRouteKey='';
 if(push&&location.hash!==hash){history.replaceState({...history.state,...snapshot(),hash:location.hash},'',location.href);history.pushState({...snapshot(),parent:false,...extra,hash,serial:Date.now()},'',hash);}
 else history.replaceState({...history.state,...snapshot(),...extra,hash},'',hash);
}
function scrollToTime(time,{immediate=false,duration=0,onFinish=null,record=false}={}){
 cancelTravel(false);heldView=manualView=resumeAnchor=null;selectedMemory=-1;setLooking(false);time=clamp(time,0,END);dismissModal();
 if(record)writeRoute(`#${routeAtTime(time)}`,true,{time,view:viewAt(time,reduced),zoom:1,memory:-1,chapter:null});
 const from=scrollY,to=scrollAtTime(time,layout);
 if(immediate||reduced){placeAt(time);drawnView=viewAt(time,reduced);requestFrame();onFinish?.();return;}
 const ms=duration||clamp(Math.abs(to-from)*.35,700,3200),start=performance.now();
 function step(now){const p=clamp((now-start)/ms);window.scrollTo({top:mix(from,to,smooth(p)),behavior:'instant'});readScroll();if(p<1)travelId=requestAnimationFrame(step);else{travelId=0;onFinish?.();}}
 travelId=requestAnimationFrame(step);
}
function startTrip(to,time,{manual=false}={}){
 cancelTravel(false);clearTimeout(routeTimer);pendingViewSave=true;heldView=resumeAnchor=null;
 const from={...drawnView,magnification:drawnView.magnification*drawnZoom};zoom=drawnZoom=1;drawnView=from;manualView=manual?to:null;
 if(reduced||!world||contextLost){drawnView={...to};placeAt(time);requestFrame();return;}
 directTrip={from,to,time,manual,start:performance.now(),duration:clamp(1000+Math.abs(from.yaw-to.yaw)*1000,1000,2300)};requestFrame();
}
function focusPeak(time,{record=true}={}){
 setMap(false);setLooking(false);dismissModal();selectedMemory=-1;
 if(record)writeRoute(`#${routeAtTime(time)}`,true,{time,view:viewAt(time,reduced),memory:-1,manual:false,look:false,zoom:1,chapter:null});
 if(currentTime<.99&&!reduced&&world&&!contextLost){scrollToTime(OVERVIEW_TIME,{duration:2900,onFinish:()=>focusPeak(time,{record:false})});return;}
 startTrip(viewAt(time,reduced),time);
}
function focusMemory(index,keyboard=false){
 const m=memories[index];if(!m)return;selectedMemory=index;setMap(false);setLooking(false);
 pendingMemoryFocus=keyboard;
 const to={yaw:(m.u-.5)*ARC_X,pitch:(.5-m.v)*ARC_Y-.045,magnification:1.7};
 startTrip(to,stops[3].time,{manual:true});$('#focus-title').textContent=m.title;$('#focus-description').textContent=m.description;$('#focus-number').textContent=`FRAME 0${index+1} / 03`;$('#focus-preview').src=`assets/${m.file}`;
}
function lookBy(dx,dy){
 if(currentTime<1||activeModal||chapterReading||!world||contextLost)return;
 cancelTravel();pendingViewSave=true;setLooking(true);heldView=null;resumeAnchor=null;selectedMemory=-1;
 const from=bounded(manualView||drawnView);manualView=bounded({...from,yaw:from.yaw+dx,pitch:from.pitch+dy});requestFrame();
}
function updateUI(time,progress,settled){
 const pickup=pickupAt(time),opening=1-smooth((time-.035)/.22),finder=reduced?smooth((time-.7)/.3):pickup.finder;
 const handling=!!world&&!contextLost&&!reduced&&time>.035&&time<.995;
 stage.classList.toggle('handling-camera',handling);stage.dataset.pickupPhase=reduced?'reduced':pickup.phase;
 $('#pickup-caption').textContent=pickup.phase==='reaching'?'Find the grip.':pickup.phase==='lifting'?'Bring it to your eye.':pickup.phase==='eyepiece'?'Find your frame.':'';
 setVisible($('#pickup-caption'),handling&&time<.94);$('#peak-map').inert=handling;$('#map-toggle').disabled=handling;
 $('#world').style.filter=!reduced&&time>.94&&time<1?`blur(${(1-finder)*.8}px)`:'none';
 setVisible($('#intro'),opening>.01,opening);$('#viewfinder').style.opacity=finder;
 const controls=time>=1&&!!world&&!contextLost&&!directTrip&&!chapterReading;
 const offGuide=lookMode||selectedMemory>=0||!!(manualView||heldView||resumeAnchor)&&viewDistance(drawnView,viewAt(time,reduced))>.02;
 setVisible($('#lens-controls'),controls);setVisible($('#look-controls'),controls);setVisible($('#resume-guide'),controls&&offGuide);
 const nearby=stops.findIndex(s=>stopWeight(time,s)>.01),stop=stops[nearby],stopIndex=stopAt(time);
 const pastStory=stop&&layout&&scrollY>=layout.chapters.find(chapter=>chapter.id===stop.id).end;
 const showStop=!!stop&&settled&&!directTrip&&!chapterReading&&!pastStory,photoPeak=showStop&&stop.id==='photography';
 const focus=selectedMemory>=0&&photoPeak;
 if(stop&&activeStop!==nearby){$('#checkpoint-number').textContent=String(nearby+1).padStart(2,'0');$('#checkpoint-name').textContent=stop.name;$('#checkpoint-title').textContent=stop.title;$('#checkpoint-brief').textContent=stop.brief;$('#explore').innerHTML=`${stop.action} <span aria-hidden="true">↗</span>`;$('#explore').dataset.kind=stop.kind;}
 $('.checkpoint-hint').textContent=`Keep scrolling. ${stop?.id==='about'?'The notebook':stop?.id==='experience'?'The album':stop?.id==='work'?'The project folio':'The photographs'} ${photoPeak?'unfold':'opens'} next.`;
 setVisible($('#checkpoint'),showStop&&!focus,stop?stopWeight(time,stop):0);$('#checkpoint').inert=!showStop||stopWeight(time,stop)<.5;
 setVisible($('#focus-note'),focus);stage.classList.toggle('photography-view',photoPeak);stage.classList.toggle('detail-focused',focus);
 if(showStop&&stopIndex>=0&&!visited.has(stop.id)){visited.add(stop.id);$('#journey-announcement').textContent=`${stop.name} peak. ${stop.action}, or scroll to continue.`;}
 activeStop=nearby;
 const wide=time>=1&&time<1.75&&!directTrip&&settled&&!manualView;
 setVisible($('#overview-note'),wide,smooth((time-1)/.25));setVisible($('#overview'),time>=1&&(time>1.8||zoom>1.01||!!manualView)&&!directTrip);
 setVisible($('#ending'),time>11.8&&!directTrip&&settled,smooth((time-11.8)/.2));
 stage.classList.toggle('at-stop',showStop);stage.dataset.peak=showStop?stop.id:'';stage.dataset.memory=focus?memories[selectedMemory].id:'';
 stage.dataset.mode=chapterReading?'reading':handling?'pickup':directTrip?'panning':lookMode?'looking':focus?'focused':showStop?'peak':wide||time>11.8?'overview':'panning';
 $('#focus-status').textContent=focus?'FRAME IN FOCUS':lookMode?'LOOKING AROUND':showStop?'FOCUS SET':time<1?'FINDING THE VIEW':wide||time>11.8?'THE WHOLE RANGE':'FRAMING THE NEXT PEAK';
 $('#lens-reading').textContent=`${showStop?`PEAK ${String(nearby+1).padStart(2,'0')}`:'RANGE'} / ${zoom.toFixed(1)}×`;
 $('#zoom-value').textContent=`${zoom.toFixed(1)}×`;$('#zoom-out').disabled=zoom<=1.001;$('#zoom-in').disabled=zoom>=1.599;
 $('#journey-progress').style.width=`${clamp((activeModal?savedY:scrollY)/range)*100}%`;$('#map-counter').textContent=`${showStop?String(nearby+1).padStart(2,'0'):'00'} / 04`;
 $$('[data-destination]').forEach(b=>{if(showStop&&b.dataset.destination===stop.id)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current');b.classList.toggle('visited',visited.has(b.dataset.destination));});
 memoryMarkers.forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===selectedMemory));b.classList.toggle('seen',seen.has(memories[i].id));});
 $('#map-caption').textContent=showStop?`Looking at ${stop.name.toLowerCase()}. Take your time.`:'Choose a peak. Take your time.';
 const hint=time<1?(reduced?'Scroll to enter the view':'Scroll to lift · scroll back to lower'):lookMode?'Drag to look · scroll to continue':photoPeak?'Keep scrolling to open the camera · or choose a frame':showStop?'Keep scrolling to open the story':wide?'Choose a peak · or scroll to explore':time>11.8?'Pick another peak. There’s more to see.':'Moving across the mountain range';
 if($('#travel-hint').dataset.hint!==hint){$('#travel-hint').dataset.hint=hint;$('#travel-hint').innerHTML=`<span class="scroll-line" aria-hidden="true"></span>${hint}`;}
}
function frame(now){
 frameId=0;if(document.hidden)return;const dirty=uiDirty;uiDirty=false;
 const dt=previousFrame?Math.min((now-previousFrame)/1000,.06):.016;previousFrame=now;const a=reduced?1:1-Math.exp(-dt*13);
 currentTime=mix(currentTime,targetTime,a);if(Math.abs(currentTime-targetTime)<.0001)currentTime=targetTime;drawnZoom=mix(drawnZoom,zoom,a);
 let desired=heldView||manualView||resumeView(currentTime,resumeAnchor,reduced);
 if(directTrip){const trip=directTrip,p=clamp((now-trip.start)/trip.duration);desired=betweenViews(trip.from,trip.to,p);if(p>=1){placeAt(trip.time);manualView=trip.manual?{...trip.to}:null;directTrip=null;}}
 for(const key of ['yaw','pitch','magnification'])drawnView[key]=mix(drawnView[key],desired[key],a);
 const distance=viewDistance(drawnView,desired),moving=!!directTrip||distance>.0001||Math.abs(currentTime-targetTime)>.0001||Math.abs(drawnZoom-zoom)>.001;
 if(moving||dirty){chapterReading=!!stories.update(activeModal?savedY:scrollY,{suppressed:!!directTrip,reduced});updateUI(currentTime,routeAt(currentTime),distance<.015);}
 if(!moving&&!activeModal&&pendingViewSave){pendingViewSave=false;writeRoute(routeForScroll(),false);}
 if(!directTrip&&pendingMemoryFocus&&!$('#focus-note').hidden){pendingMemoryFocus=false;$('#open-memory').focus({preventScroll:true});}
 if(!activeModal&&!chapterReading&&!reduced)ambientClock+=dt;
 if(world&&!contextLost&&(moving||now-lastRender>32||reduced)){
  const points=world.render({time:currentTime,view:drawnView,zoom:drawnZoom,reduced,elapsed:ambientClock});lastRender=now;
  if(moving||dirty){const occupied=['#intro','#checkpoint','#focus-note','#ending','#overview-note','#peak-map','#lens-controls','#look-controls'].map($).filter(el=>!el.hidden&&getComputedStyle(el).opacity!=='0').map(el=>el.getBoundingClientRect());
  points.forEach((point,i)=>{
   const memory=i>=stops.length,marker=memory?memoryMarkers[i-stops.length]:markers[i],padding=memory?24:70;
   const covered=occupied.some(r=>point.x+padding>r.left&&point.x-padding<r.right&&point.y>r.top&&point.y-(memory?30:80)<r.bottom);
   const photoArea=currentTime>=9.45&&currentTime<=11.1;
   const eligible=memory?photoArea&&!directTrip:!(i===3&&photoArea);
   const show=currentTime>=.99&&!activeModal&&!chapterReading&&eligible&&point.visible&&!covered&&point.x>(memory?30:65)&&point.x<stage.clientWidth-(memory?30:65)&&point.y>170&&point.y<stage.clientHeight-100;
   marker.hidden=!show;if(show){marker.style.left=`${point.x}px`;marker.style.top=`${point.y}px`;}
  });}
 }else if(!world||contextLost)[...markers,...memoryMarkers].forEach(m=>m.hidden=true);
 if(moving||(!reduced&&world&&!contextLost&&!activeModal&&!chapterReading))requestFrame(false);
}
window.addEventListener('scroll',readScroll,{passive:true});window.addEventListener('wheel',()=>cancelTravel(),{passive:true});window.addEventListener('touchstart',e=>{if(e.target.closest('button,a,dialog'))return;cancelTravel();},{passive:true});
window.addEventListener('keydown',e=>{if(['PageDown','PageUp','Home','End','ArrowDown','ArrowUp',' '].includes(e.key)&&!activeModal&&e.target!==$('#world'))cancelTravel();if(e.key==='Escape'){if(mapOpen)setMap(false);if(lookMode)setLooking(false);}});
window.addEventListener('resize',()=>measure(true),{passive:true});
$('#pickup').addEventListener('click',()=>{writeRoute('#range',true,{time:OVERVIEW_TIME,view:{...overview},chapter:null});scrollToTime(OVERVIEW_TIME,{duration:3200});});
$('#replay').addEventListener('click',()=>focusPeak(OVERVIEW_TIME));$('#overview').addEventListener('click',()=>focusPeak(OVERVIEW_TIME));
$('.wordmark').addEventListener('click',e=>{e.preventDefault();zoom=1;scrollToTime(0,{record:true});});
$$('[data-destination]').forEach(b=>b.addEventListener('click',()=>focusPeak(stops.find(s=>s.id===b.dataset.destination).time)));
$('#map-toggle').addEventListener('click',()=>setMap(!mapOpen));
$('#motion-toggle').addEventListener('click',()=>{reduced=!reduced;savedPreference=reduced?'reduced':'full';try{localStorage.setItem('finding-frame-motion-v2',savedPreference);}catch{}syncMotion();});
media.addEventListener('change',e=>{if(!savedPreference){reduced=e.matches;syncMotion();}});
function setZoom(value){zoom=Math.round(clamp(value,1,1.6)*10)/10;pendingViewSave=true;requestFrame();}
$('#zoom-in').addEventListener('click',()=>setZoom(zoom+.2));$('#zoom-out').addEventListener('click',()=>setZoom(zoom-.2));$('#zoom-reset').addEventListener('click',()=>setZoom(1));
$('#look-toggle').addEventListener('click',()=>{if(lookMode)setLooking(false);else lookBy(0,0);});
$$('[data-look]').forEach(b=>b.addEventListener('click',()=>{const [x,y]=b.dataset.look.split(',').map(Number);lookBy(x,y);}));
$('#resume-guide').addEventListener('click',()=>{selectedMemory=-1;setLooking(false);startTrip(viewAt(currentTime,reduced),currentTime);});
$('#world').addEventListener('keydown',e=>{const delta={ArrowLeft:[-.07,0],ArrowRight:[.07,0],ArrowUp:[0,.04],ArrowDown:[0,-.04]}[e.key];if(delta&&currentTime>=1){e.preventDefault();lookBy(...delta);}});
stage.addEventListener('pointerdown',e=>{if(currentTime<1||activeModal||e.target.closest('button,a,nav,section,footer,header')||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false};});
stage.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.lastX,dy=e.clientY-drag.lastY;
 if(!drag.moved){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;if(e.pointerType==='touch'&&!lookMode&&Math.abs(e.clientY-drag.y)>Math.abs(e.clientX-drag.x)){drag=null;return;}drag.moved=true;stage.setPointerCapture(e.pointerId);}
 lookBy(-dx/stage.clientWidth*1.25,dy/stage.clientHeight*.65);drag.lastX=e.clientX;drag.lastY=e.clientY;
});
for(const name of ['pointerup','pointercancel'])stage.addEventListener(name,()=>{if(drag?.moved)writeRoute(`#${routeAtTime(currentTime)}`,false);drag=null;});
memoryMarkers.forEach((b,i)=>b.addEventListener('click',e=>focusMemory(i,e.detail===0)));
$('#open-memory').addEventListener('click',()=>openDialog('photos',$('#open-memory'),{photoIndex:selectedMemory,sheet:false}));
$('#all-frames').addEventListener('click',()=>seekChapter('photography','intro'));
for(const id of ['story-skip','story-return-button'])$('#'+id).addEventListener('click',()=>focusPeak(11.8));
const dialogs={photos:$('#photo-dialog'),album:$('#album-dialog'),projects:$('#project-dialog'),about:$('#about-dialog'),collection:$('#collection-dialog')};
function dismissModal(){if(!activeModal)return;const old=activeModal;activeModal=null;old.close();document.documentElement.style.overflow='';document.body.style.overflow='';window.scrollTo({top:savedY,behavior:'instant'});}
function openDialog(kind,trigger=document.activeElement,{record=true,photoIndex=-1,sheet=true}={}){
 const dialog=dialogs[kind];if(!dialog)return;cancelTravel();pendingViewSave=false;heldView={...drawnView};
 if(record)history.replaceState({...history.state,...snapshot(),hash:location.hash},'',location.href);
 if(activeModal){const original=returnFocus;dismissModal();trigger=original;}
 savedY=scrollY;returnFocus=trigger;activeModal=dialog;document.documentElement.style.overflow='hidden';document.body.style.overflow='hidden';
 if(kind==='photos'){configuringPhoto=true;setPhotoMode(sheet?'sheet':'viewer',false);if(photoIndex>=0)showPhoto(photoIndex);syncSeen();configuringPhoto=false;}
 dialog.showModal();dialog.scrollTop=0;
 if(record){lastRouteKey='';const base={photos:'photography',album:'experience',projects:'work',about:'about',collection:'collection'}[kind];const suffix=kind==='photos'?`/${photoMode==='sheet'?'sheet':memories[photo].id}`:kind==='collection'?'':'/story';history.pushState({...snapshot(),hash:`#${base}${suffix}`,parent:true,serial:Date.now()},'',`#${base}${suffix}`);}
 requestFrame();
}
Object.values(dialogs).forEach(dialog=>{
 dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{if(dialog.open||activeModal!==dialog)return;activeModal=null;document.documentElement.style.overflow='';document.body.style.overflow='';window.scrollTo({top:savedY,behavior:'instant'});targetTime=cameraTimeAt(savedY,layout);returnFocus?.focus({preventScroll:true});requestFrame();if(!restoring){if(history.state?.parent)history.back();else writeRoute(routeForScroll(savedY),false,{parent:false});}});
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
});
$('#explore').addEventListener('click',e=>{const stop=stops[activeStop];if(stop)seekChapter(stop.id,'intro',e.detail===0);});$('#about-open').addEventListener('click',e=>openDialog('about',e.currentTarget));$('#contact-open').addEventListener('click',e=>openDialog('about',e.currentTarget));$('#collection-open').addEventListener('click',e=>openDialog('collection',e.currentTarget));$('.skip-link').addEventListener('click',e=>{e.preventDefault();openDialog('collection',e.currentTarget);});$$('[data-open]').forEach(b=>b.addEventListener('click',()=>openDialog(b.dataset.open)));
function syncSeen(){
 const count=memories.filter(m=>seen.has(m.id)).length;$('#contact-count').textContent=`${count} of 3 photographs opened`;
 $('#reset-seen').disabled=count===0;
 $$('[data-print]').forEach((b,i)=>{b.classList.toggle('seen',seen.has(memories[i].id));b.querySelector('.print-seen').textContent=seen.has(memories[i].id)?'Viewed ✓':'Open photograph ↗';});
}
function rememberPhoto(){if(photoMode!=='viewer'||activeModal!==dialogs.photos)return;seen.add(memories[photo].id);try{localStorage.setItem('finding-frame-seen-v1',JSON.stringify([...seen]));}catch{}syncSeen();}
function setPhotoMode(mode,record=true){photoMode=mode;$('#contact-sheet').hidden=mode!=='sheet';$('#photo-viewer').hidden=mode!=='viewer';$('#sheet-return').hidden=mode!=='viewer';$('#photo-title').textContent=mode==='sheet'?photography.title:memories[photo]?.title||'An eye for light.';$('#photo-dialog').classList.toggle('showing-sheet',mode==='sheet');if(record&&activeModal===dialogs.photos){rememberPhoto();writeRoute(`#photography/${mode==='sheet'?'sheet':memories[photo].id}`,false);}}
$$('[data-print]').forEach(b=>b.addEventListener('click',()=>{setPhotoMode('viewer',false);showPhoto(+b.dataset.print);$('#photo-dialog').scrollTop=0;$('#photo-next').focus();}));
$('#sheet-return').addEventListener('click',()=>{setPhotoMode('sheet');$(`[data-print="${photo}"]`).focus();});
$('#reset-seen').addEventListener('click',()=>{seen.clear();try{localStorage.removeItem('finding-frame-seen-v1');}catch{}syncSeen();requestFrame();});

const photos=memories;
let photo=0,photoZoom=1;
function syncPhotoZoom(){
  $('#viewer-image').style.transform=`scale(${photoZoom})`;$('#viewer-image').style.cursor=photoZoom===1?'zoom-in':'crosshair';
  $('#photo-zoom-reset').textContent=`${photoZoom.toFixed(1)}×`;$('#photo-zoom-out').disabled=photoZoom===1;$('#photo-zoom-in').disabled=photoZoom>=3;
}
function showPhoto(index){photo=(index+photos.length)%photos.length;const p=photos[photo];$('#viewer-image').src=`assets/${p.file}`;$('#viewer-image').alt=p.alt;$('#photo-caption').textContent=p.title;photoZoom=1;$('#viewer-image').style.transformOrigin='50% 50%';syncPhotoZoom();$$('[data-photo]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===photo)));if(activeModal===dialogs.photos){$('#photo-title').textContent=photoMode==='sheet'?photography.title:memories[photo].title;rememberPhoto();if(!restoring&&!configuringPhoto)writeRoute(`#photography/${photoMode==='sheet'?'sheet':memories[photo].id}`,false);}}
$('#photo-prev').addEventListener('click',()=>showPhoto(photo-1));$('#photo-next').addEventListener('click',()=>showPhoto(photo+1));
$$('[data-photo]').forEach(b=>b.addEventListener('click',()=>showPhoto(+b.dataset.photo)));
$('#photo-zoom-in').addEventListener('click',()=>{photoZoom=clamp(photoZoom+.5,1,3);syncPhotoZoom();});$('#photo-zoom-out').addEventListener('click',()=>{photoZoom=clamp(photoZoom-.5,1,3);syncPhotoZoom();});$('#photo-zoom-reset').addEventListener('click',()=>{photoZoom=1;syncPhotoZoom();});
$('#viewer-image').addEventListener('click',e=>{
  const r=$('#photo-stage').getBoundingClientRect();$('#viewer-image').style.transformOrigin=`${clamp((e.clientX-r.left)/r.width)*100}% ${clamp((e.clientY-r.top)/r.height)*100}%`;
  if(photoZoom===1)photoZoom=2;syncPhotoZoom();
});
$('#photo-dialog').addEventListener('keydown',e=>{if(photoMode!=='viewer')return;if(e.key==='ArrowRight'){e.preventDefault();showPhoto(photo+1);}if(e.key==='ArrowLeft'){e.preventDefault();showPhoto(photo-1);}});

let albumPage=0;
function showPage(index){albumPage=clamp(index,0,pages.length-1);const p=pages[albumPage];for(const [id,key]of [['album-date','date'],['album-company','company'],['album-role','role'],['album-chapter','chapter'],['album-heading','heading'],['album-body','body'],['album-note','note']])$('#'+id).textContent=p[key];$('#album-page').textContent=`${String(albumPage+1).padStart(2,'0')} / 04`;$('#album-prev').disabled=albumPage===0;$('#album-next').disabled=albumPage===pages.length-1;}
$('#album-prev').addEventListener('click',()=>showPage(albumPage-1));$('#album-next').addEventListener('click',()=>showPage(albumPage+1));
$('#album-dialog').addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();showPage(albumPage+1);}if(e.key==='ArrowLeft'){e.preventDefault();showPage(albumPage-1);}});
let selectedProject=0;
$('#project-tabs').innerHTML=projects.map((p,i)=>`<button id="project-tab-${i}" type="button" role="tab" aria-selected="${i===0}" aria-controls="project-content" data-project="${i}" tabindex="${i===0?0:-1}"><span>${p.name}</span></button>`).join('');
function showProject(index,focus=false){selectedProject=index;const p=projects[index];for(const [id,key]of [['project-context','context'],['project-heading','heading'],['project-lead','lead'],['project-work','work'],['project-outcome','outcome'],['project-outcome-label','outcomeLabel'],['project-stack','stack']])$('#'+id).textContent=p[key];$('#project-note').textContent=p.note||'';$('#project-process').hidden=!p.note;$('#project-content').setAttribute('aria-labelledby',`project-tab-${index}`);$$('[data-project]').forEach((b,i)=>{b.setAttribute('aria-selected',String(i===index));b.tabIndex=i===index?0:-1;});if(focus)$(`#project-tab-${index}`).focus();}
$$('[data-project]').forEach(b=>{b.addEventListener('click',()=>showProject(+b.dataset.project));b.addEventListener('keydown',e=>{let next;if(e.key==='ArrowRight')next=(selectedProject+1)%projects.length;if(e.key==='ArrowLeft')next=(selectedProject+projects.length-1)%projects.length;if(e.key==='Home')next=0;if(e.key==='End')next=projects.length-1;if(next!==undefined){e.preventDefault();showProject(next,true);}});});

function restoreRoute(){
 const key=location.href+'|'+(history.state?.serial||'');if(key===lastRouteKey)return;lastRouteKey=key;
 restoring=true;clearTimeout(routeTimer);cancelTravel(false);dismissModal();setMap(false);drag=null;pendingViewSave=pendingMemoryFocus=false;
 const route=parseRoute(location.hash),state=history.state?.localPortfolio&&history.state.hash===location.hash&&Number.isFinite(history.state.time)?history.state:null;
 zoom=drawnZoom=state?.zoom||1;placeAt(state?.time??route.time);
 const chapterY=state?.chapter?stories.restore(state.chapter):route.chapter?stories.target(route.id,route.chapter):null;
 if(chapterY!==null){pageY=chapterY;window.scrollTo({top:chapterY,behavior:'instant'});currentTime=targetTime=cameraTimeAt(chapterY,layout);}
 drawnView={...(state?.view||viewAt(currentTime,reduced))};
 heldView=state?{...drawnView}:null;manualView=state?.manual?{...drawnView}:null;resumeAnchor=null;selectedMemory=state?.memory??-1;setLooking(!!state?.look);
 if(selectedMemory>=0){const m=memories[selectedMemory];$('#focus-title').textContent=m.title;$('#focus-description').textContent=m.description;$('#focus-number').textContent=`FRAME 0${selectedMemory+1} / 03`;$('#focus-preview').src=`assets/${m.file}`;}
 chapterReading=!!stories.update(scrollY,{reduced});
 if(route.story||route.id==='collection')openDialog(route.story||'collection',null,{record:false,photoIndex:route.photo,sheet:route.photo<0});
 else if(state?.focusId&&document.getElementById(state.focusId))document.getElementById(state.focusId).focus({preventScroll:true});
 else if(chapterY!==null){const position=stories.capture(chapterY);if(position)stories.focus(position.id,position.key);}
 restoring=false;requestFrame();
}
window.addEventListener('popstate',restoreRoute);window.addEventListener('hashchange',restoreRoute);
showPhoto(0);showPage(0);showProject(0);syncSeen();setMap(false);syncMotion();measure(false);restoreRoute();
history.replaceState({...history.state,...snapshot(),hash:location.hash||'#start'},'',location.hash||'#start');
const resizeObserver=new ResizeObserver(()=>measure(true));resizeObserver.observe(stage);stories.roots.forEach(root=>{resizeObserver.observe(root);root.querySelectorAll('.object-page-content').forEach(page=>resizeObserver.observe(page));});
document.fonts?.ready.then(()=>measure(true));
function fallback(message){document.body.classList.add('world-unavailable');$('#loading-note').hidden=true;let note=$('.fallback-note');if(!note){note=document.createElement('p');note.className='fallback-note';stage.append(note);}note.textContent=message;requestFrame();}
$('#world').addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;fallback('The animated view paused. Every story is still available through Peaks or All stories.');});
$('#world').addEventListener('webglcontextrestored',()=>{contextLost=false;document.body.classList.remove('world-unavailable');$('.fallback-note')?.remove();requestFrame();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frameId);frameId=0;cancelTravel();}else{previousFrame=0;requestFrame();}});
try{const {createWorld}=await import('./world.js?v=29.1');world=await createWorld($('#world'));measure(false);requestFrame();document.body.classList.add('world-ready');$('#loading-note').hidden=true;}catch(error){console.error('Mountain view unavailable:',error);fallback('The animated view isn’t available here. Choose Peaks or All stories to explore the portfolio.');}
