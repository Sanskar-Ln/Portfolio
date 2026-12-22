import {clamp} from './journey.js';
import {chapterPosition,chapterScroll} from './scroll-layout.js?v=29.1';
import {createObjectTimeline,objectPoseAt} from './object-motion.js?v=29.1';
import {coverContents,objectNames} from './object-covers.js?v=29.1';

// The object stays at the lookout. Native document scroll opens, reads and turns it.
export function createScrollChapter({id,root,labels,onSeek}){
  const runway=root.querySelector('.story-shell');
  const sources=[...runway.children].flatMap(child=>child.id==='story-photographs'?[...child.children]:[child]);
  const buttons=[...root.querySelectorAll('.story-chapters button')];
  const stage=document.createElement('div');stage.className='object-stage';
  stage.innerHTML=`<div class="object-case"><div class="object-page-stack" aria-hidden="true"></div><div class="object-papers"></div><div class="object-lid"><div class="object-cover-face">${coverContents(id)}<p class="cover-open-cue">Scroll to open <span aria-hidden="true">↓</span></p></div></div><div class="object-binding" aria-hidden="true">${Array.from({length:id==='about'?9:3},()=>'<i></i>').join('')}</div></div><p class="object-gesture" aria-live="off"></p>`;
  const papers=sources.map((source,index)=>{
    const paper=document.createElement('div');paper.className='object-paper';
    const content=document.createElement('div');content.className='object-page-content';content.append(source);
    paper.append(content);paper.insertAdjacentHTML('beforeend',`<span class="object-page-number" aria-hidden="true">${String(index+1).padStart(2,'0')} / ${String(sources.length).padStart(2,'0')}</span>`);
    stage.querySelector('.object-papers').append(paper);
    return {paper,content,source,key:index===0?'intro':source.dataset.storySection};
  });
  runway.replaceChildren(stage);runway.classList.add('object-runway');root.classList.add('object-story');
  root.dataset.object=id;root.setAttribute('aria-label',objectNames[id]);
  const lid=stage.querySelector('.object-lid'),gesture=stage.querySelector('.object-gesture');
  let layout=null,timeline=null,anchors=[],top=0,runStart=0,stageTop=158,lastKey='',lastReading=-1,currentPose=null;
  root.querySelectorAll('[data-chapter]').forEach((button,index)=>{
    if(!button.id)button.id=`${id}-jump-${button.dataset.chapter}-${index}`;
    button.addEventListener('click',event=>onSeek(id,button.dataset.chapter,event.detail===0));
  });
  // Focus on a link lower on a long leaf seeks that part of its native scroll span.
  stage.addEventListener('focusin',event=>{
    if(!timeline||lastReading<0)return;
    const page=papers[lastReading];if(!page.content.contains(event.target))return;
    const leaf=timeline.leaves[lastReading],rect=event.target.getBoundingClientRect(),view=page.paper.getBoundingClientRect();
    if(leaf.overflow&&(rect.top<view.top+15||rect.bottom>view.bottom-45)){
      const offset=rect.top-view.top+leaf.overflow*(lastReading===currentPose?.index?currentPose.read:0);
      window.scrollTo({top:runStart+leaf.start+timeline.hold*.3+clamp(offset-70,0,leaf.overflow),behavior:'instant'});
    }
  });
  return {
    id,root,
    prepare(height){
      stageTop=innerWidth<=650?146:158;
      const pageHeight=Math.max(280,Math.min(650,height-stageTop-80));
      root.style.setProperty('--object-height',`${pageHeight}px`);root.style.setProperty('--object-top',`${stageTop}px`);
      timeline=createObjectTimeline(papers.map(page=>({key:page.key,height:page.content.offsetHeight})),pageHeight);
      runway.style.height=`${timeline.length+pageHeight+40}px`;
    },
    measure(next,height){
      layout=next;top=layout.start+height;root.style.top=`${top}px`;
      runStart=top+runway.offsetTop+20-stageTop;
      anchors=[{key:'intro',y:layout.start},...timeline.leaves.slice(1).map(leaf=>({key:leaf.key,y:runStart+leaf.start}))];
    },
    capture(y){const position=layout?chapterPosition(y,anchors,layout.end):null;return position?{id,...position}:null;},
    restore(position){return layout?chapterScroll(position,anchors,layout.end):null;},
    target(key){return key==='intro'?runStart:anchors.find(a=>a.key===key)?.y??runStart;},
    focus(key){
      const page=papers.find(page=>page.key===key);
      const target=key==='intro'&&currentPose?.cover<.99?lid.querySelector('h2'):page?.source.querySelector('h2,h3');
      target?.focus({preventScroll:true});
    },
    update(y,{suppressed=false,reduced=false}={}){
      if(!layout||!timeline)return null;
      const position=this.capture(y),visible=!!position&&!suppressed;
      root.style.visibility=visible?'visible':'hidden';root.inert=!visible;root.setAttribute('aria-hidden',String(!visible));
      stage.style.opacity=visible?'1':'0';
      if(!visible){lastKey='';return null;}
      const pose=objectPoseAt(y-runStart,timeline,reduced);currentPose=pose;
      const visibleIndex=pose.next>=0&&pose.turn>=.5?pose.next:pose.index;
      const visibleKey=papers[visibleIndex].key;
      root.dataset.chapter=visibleKey;root.dataset.objectPhase=pose.phase;
      root.style.setProperty('--story-progress',clamp((y-layout.start)/layout.length));
      root.style.setProperty('--cover-open',pose.cover);
      const coverVisible=pose.cover<.995;
      lid.style.visibility=coverVisible?'visible':'hidden';lid.inert=!coverVisible;lid.setAttribute('aria-hidden',String(!coverVisible));
      papers.forEach((page,index)=>{
        const current=index===pose.index,next=index===pose.next,shown=!coverVisible&&(current||next);
        const readable=!coverVisible&&index===visibleIndex;
        page.paper.style.visibility=shown?'visible':'hidden';page.paper.inert=!readable;page.paper.setAttribute('aria-hidden',String(!readable));
        page.paper.style.zIndex=current?'3':'2';
        page.paper.style.setProperty('--page-turn',current?pose.turn:0);
        page.paper.style.setProperty('--turn-shade',next?Math.sin(pose.turn*Math.PI)*.2:0);
        page.content.style.transform=`translateY(${-timeline.leaves[index].overflow*(current?pose.read:0)}px)`;
      });
      lastReading=coverVisible?-1:visibleIndex;
      gesture.textContent=pose.phase==='closed'||pose.phase==='opening'?`Scroll to open the ${objectNames[id]}`:pose.phase==='closing'?'Keep scrolling back to the mountains':pose.phase==='turning'?'A new page · scroll back to return':timeline.leaves[pose.index].overflow&&pose.read<1?'Scroll to read this page, then turn it':pose.index===papers.length-1?'Scroll to close and return to the mountains':'Scroll to turn the page';
      if(visibleKey!==lastKey){
        buttons.forEach(button=>{if(button.dataset.chapter===visibleKey)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');});
        root.querySelector('.story-current').textContent=labels[visibleKey]||'';lastKey=visibleKey;
      }
      return position;
    }
  };
}
