import {clamp} from './journey.js';
import {chapterPosition,chapterScroll} from './scroll-layout.js?v=29.1';
import {createObjectTimeline,objectPoseAt} from './object-motion.js?v=29.1';
import {coverContents,objectNames} from './object-covers.js?v=29.1';
import {pairBookPages,turningFaces} from './book-layout.js?v=29.1';
import {bookChapters} from './book-content.js?v=29.1';

// Two fixed page stacks and one double-sided leaf rotating around their shared spine.
export function createBoundBook({id,root,labels,onSeek,onNext}){
 const runway=root.querySelector('.story-shell'),chapters=bookChapters(id);
 root.classList.add('object-story','bound-book');root.removeAttribute('aria-labelledby');root.setAttribute('aria-label',objectNames[id]);
 runway.classList.add('object-runway');
 runway.innerHTML=`<div class="object-stage book-stage"><div class="book-case"><div class="book-board"></div><div class="book-pages"></div><div class="book-turner" aria-hidden="true" inert><div class="book-turn-front book-leaf"></div><div class="book-turn-back book-leaf"></div></div><div class="book-spine" aria-hidden="true"></div><div class="book-cover"><div class="object-cover-face">${coverContents(id)}<p class="cover-open-cue">Scroll to open ↓</p></div><div class="book-cover-inside book-left book-leaf" aria-hidden="true" inert></div></div></div><p class="object-gesture"></p></div><div class="book-measure" aria-hidden="true" inert></div>`;
 const stage=root.querySelector('.book-stage'),holder=root.querySelector('.book-pages'),turner=root.querySelector('.book-turner'),front=turner.firstElementChild,back=turner.lastElementChild,cover=root.querySelector('.book-cover'),cue=root.querySelector('.object-gesture'),measure=root.querySelector('.book-measure');
 const insideCover=cover.querySelector('.book-cover-inside');
 let layout,timeline,anchors=[],sheets=[],spreads=[],runStart=0,stageTop=158,signature='',single=false,lastTurn=-1,lastCoverPage=-1;
 root.addEventListener('click',event=>{
  const chapter=event.target.closest('[data-chapter]'),next=event.target.closest('[data-next-peak]');
  if(chapter)onSeek(id,chapter.dataset.chapter,event.detail===0);
  if(next)onNext(next.dataset.nextPeak);
 });
 function element(html){const t=document.createElement('template');t.innerHTML=html;return t.content.firstElementChild;}
 function leaf(key){const paper=document.createElement('article');paper.className='book-leaf';paper.dataset.bookChapter=key;paper.innerHTML='<div class="book-copy"></div><span class="book-page-number" aria-hidden="true"></span>';return paper;}
 function paginate(blocks,key){
  const result=[];let paper=leaf(key),copy=paper.firstElementChild;measure.replaceChildren(paper);
  const finish=()=>{if(copy.children.length)result.push(paper);paper=leaf(key);copy=paper.firstElementChild;measure.replaceChildren(paper);};
  const over=()=>copy.scrollHeight>copy.clientHeight+1;
  const queue=blocks.map(html=>element(html));
  while(queue.length){
   let block=queue.shift();
   // Paragraphs can continue onto the next leaf; text never translates vertically.
   if(block.tagName==='P'&&!block.querySelector('a,img,button,br')){
    const words=block.textContent.trim().split(/\s+/);block.textContent='';copy.append(block);
    for(const word of words){const previous=block.textContent;block.textContent=previous?previous+' '+word:word;
     if(over()){
      if(previous)block.textContent=previous;else block.remove();
      const template=block.cloneNode(false);finish();block=template;block.textContent=word;copy.append(block);
     }
    }
   }else{
    copy.append(block);
    if(over()&&copy.children.length>1){block.remove();finish();copy.append(block);}
    // Large grouped cards become regular blocks on short screens.
    if(over()&&block.children.length&&block.tagName!=='A'&&block.tagName!=='BUTTON'&&block.tagName!=='FIGURE'){
     block.remove();queue.unshift(...[...block.children]);continue;
    }
   }
  }
  finish();measure.replaceChildren();return result;
 }
 function cloneFace(face,paper){
  face.replaceChildren(...[...paper.children].map(node=>node.cloneNode(true)));
  face.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));face.querySelectorAll('a,button').forEach(node=>node.tabIndex=-1);
 }
 return {
  id,root,
  prepare(height){
   single=innerWidth<=650;root.classList.toggle('book-single',single);stageTop=single?146:158;
   const pageHeight=Math.max(240,Math.min(650,height-stageTop-80));root.style.setProperty('--object-height',pageHeight+'px');root.style.setProperty('--object-top',stageTop+'px');
   const width=root.clientWidth/(single?1:2),nextSignature=[width,pageHeight,single,getComputedStyle(root).fontSize,document.fonts?.status].join(':');
   if(nextSignature!==signature){
    signature=nextSignature;measure.style.width=width+'px';sheets=[];spreads=[];holder.replaceChildren();
    const packed=pairBookPages(chapters.map(chapter=>({key:chapter.key,pages:[...paginate(chapter.left,chapter.key),...paginate(chapter.right,chapter.key)]})),single);
    spreads=packed.spreads;sheets=packed.pages.map(entry=>{if(entry.page)return entry.page;const page=leaf(entry.key);page.firstElementChild.innerHTML='<figure class="book-photo book-endpaper"><img src="assets/mountains-wide-original.jpeg" width="1280" height="960" alt="Snow-covered mountains above clouds and distant ridges."><figcaption>Sanskar Soni · Mountain studies</figcaption></figure>';return page;});
    sheets.forEach((paper,i)=>{paper.classList.add(single?'book-right':i%2?'book-right':'book-left');paper.lastElementChild.textContent=String(i+1).padStart(2,'0');holder.append(paper);});
    lastTurn=-1;lastCoverPage=-1;
   }
   timeline=createObjectTimeline(spreads.map(spread=>({key:spread.key,height:pageHeight})),pageHeight);
   runway.style.height=timeline.length+pageHeight+40+'px';
  },
  measure(next,height){layout=next;const top=layout.start+height;root.style.top=top+'px';runStart=top+runway.offsetTop+20-stageTop;
   const seen=new Set(['intro']);anchors=[{key:'intro',y:layout.start}];timeline.leaves.forEach(leaf=>{if(!seen.has(leaf.key)){seen.add(leaf.key);anchors.push({key:leaf.key,y:runStart+leaf.start});}});
  },
  capture(y){const p=layout?chapterPosition(y,anchors,layout.end):null;return p?{id,...p}:null;},
  restore(p){return layout?chapterScroll(p,anchors,layout.end):null;},
  target(key){return key==='intro'?runStart:anchors.find(a=>a.key===key)?.y??runStart;},
  focus(key){const target=key==='intro'&&root.dataset.objectPhase==='closed'?cover.querySelector('h2'):sheets.find(page=>page.dataset.bookChapter===key)?.querySelector('h3');target?.focus({preventScroll:true});},
  update(y,{suppressed=false,reduced=false}={}){
   if(!layout||!timeline)return null;const position=this.capture(y),visible=!!position&&!suppressed;
   root.style.visibility=visible?'visible':'hidden';stage.style.opacity=visible?'1':'0';root.inert=!visible;root.setAttribute('aria-hidden',String(!visible));if(!visible)return null;
   const pose=objectPoseAt(y-runStart,timeline,reduced),current=spreads[pose.index],next=spreads[pose.next],turning=!!next&&pose.turn>0;
   root.dataset.objectPhase=pose.phase;root.dataset.chapter=current.key;root.style.setProperty('--cover-open',pose.cover);root.style.setProperty('--story-progress',clamp((y-layout.start)/layout.length));
   const coverVisible=pose.cover<.999;
   cover.style.visibility=coverVisible?'visible':'hidden';cover.inert=!coverVisible;cover.setAttribute('aria-hidden',String(!coverVisible));
   root.toggleAttribute('data-cover-moving',coverVisible);
   const frontFacing=coverVisible&&pose.cover<.5;
   root.toggleAttribute('data-cover-front',frontFacing);
   if(coverVisible&&!single){
    // After the spine crossing, the inside cover supplies the growing left half.
    root.style.setProperty('--left-stack',frontFacing?'50%':50*(1+Math.cos(pose.cover*Math.PI))+'%');
   }
   if(coverVisible&&!single&&lastCoverPage!==current.left){
    cloneFace(insideCover,sheets[current.left]);lastCoverPage=current.left;
   }
   root.style.setProperty('--book-turn',pose.turn);root.style.setProperty('--book-shadow',Math.sin(pose.turn*Math.PI)*.25);
   turner.style.visibility=turning?'visible':'hidden';
   if(turning&&lastTurn!==pose.index){const faces=turningFaces(spreads,pose.index,single);cloneFace(front,sheets[faces.front]);cloneFace(back,sheets[faces.back]);lastTurn=pose.index;}
   const readable=next&&pose.turn>.5?next:current;
   sheets.forEach((paper,i)=>{
    const currentPage=i===current.left||i===current.right,nextPage=next&&(i===next.left||i===next.right);
    // The left page travels with the cover. Only the right stack sits underneath.
    const shown=coverVisible?pose.cover>.001&&i===current.right:currentPage||nextPage;
    const active=!coverVisible&&(i===readable.left||i===readable.right);
    paper.style.visibility=shown?'visible':'hidden';paper.inert=!active;paper.setAttribute('aria-hidden',String(!active));
    paper.style.zIndex=turning?(i===current.left&&!single||i===next.right?'2':'1'):'2';
   });
   root.querySelectorAll('.story-chapters [data-chapter]').forEach(button=>{if(button.dataset.chapter===readable.key)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');});
   root.querySelector('.story-current').textContent=labels[readable.key]||'';
   cue.textContent=coverVisible?(pose.phase==='closing'?'Keep scrolling back to the mountains':`Scroll to open the ${objectNames[id]}`):turning?'Turn the leaf · scroll back to reverse':pose.index===spreads.length-1?'Scroll to close the book':`Scroll to turn ${single?'the page':'the right-hand page'} · ${single?'page':'spread'} ${pose.index+1} of ${spreads.length}`;
   return position;
  }
 };
}
