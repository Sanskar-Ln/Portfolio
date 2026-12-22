import {projects,chapterKeys} from './story-data.js?v=29.1';
import {stops} from './journey.js?v=29.1';
import {createScrollChapter} from './scroll-chapter.js?v=29.1-reveal';
import {createBoundBook} from './bound-book.js?v=29.1-endpaper';
import {createPhotoStory} from './photo-story.js?v=29.1-reveal';

const cue=text=>`<p class="story-scroll-cue"><span aria-hidden="true">↓</span>${text}</p>`;
const heading=(id,key,text)=>`<h3 tabindex="-1" id="${id}-title-${key}">${text}</h3>`;
const section=(id,key,classes,content)=>`<article class="${classes}" data-story-section="${key}" aria-labelledby="${id}-title-${key}">${content}</article>`;
const chapterButton=(key,label,index)=>`<button type="button" data-chapter="${key}" aria-label="Go to ${label}">${index}<span>${label}</span></button>`;
const next={about:['experience','The next chapter awaits.','Experience'],experience:['work','From experience to the work.','Selected work'],work:['photography','A different way of seeing.','Photography']};
function outro(id){const [destination,title,label]=next[id];return `<footer class="story-outro" data-story-section="return"><p class="eyebrow">Back to the mountains · Next peak ${String(stops.findIndex(s=>s.id===destination)+1).padStart(2,'0')}</p>${heading(id,'return',title)}<p>Keep scrolling to the ${label.toLowerCase()} peak.<br>The view will lead you there.</p><button type="button" data-next-peak="${destination}">Go to ${label}<span aria-hidden="true">↗</span></button><span class="story-outro-arrow" aria-hidden="true">↓</span></footer>`;}

function workContent(){return `<header class="story-intro folio-cover"><p class="eyebrow">Selected work · Project folio</p><div class="story-intro-copy"><h2 tabindex="-1" id="work-scroll-title">Things<br>I’ve <em>built.</em></h2><p>Credit profiles and an e-commerce platform. The problems, my contributions, and what came next.</p></div><div class="folio-index">${projects.map(p=>`<button type="button" data-chapter="${p.id}"><strong>${p.name}</strong><span>${p.context}</span><span aria-hidden="true">↘</span></button>`).join('')}</div>${cue('Scroll through the projects')}</header>`+
projects.map(p=>section('work',p.id,'folio-project',`<div class="folio-project-label"><p class="eyebrow">${p.context}</p></div>${heading('work',p.id,p.heading)}<p class="folio-lead">${p.lead}</p><div class="folio-columns"><section><h4>My work</h4><p>${p.work}</p></section><section><h4>${p.outcomeLabel}</h4><p>${p.outcome}</p></section></div>${p.note?`<aside class="folio-note"><h4>From the process</h4><p>${p.note}</p></aside>`:''}<p class="folio-stack">${p.stack}</p>`)).join('')+outro('work');}

export function createPortfolioStories({onSeek,onInspect,onNext}){
  const labels={about:{intro:'The field notebook',perspective:'A way of looking',contact:'Keep in touch',return:'Next: Experience'},experience:{intro:'The career album',locobuzz:'Locobuzz',decorait:'Decorait',nestara:'Nestara',return:'Next: Selected work'},work:{intro:'The project folio',...Object.fromEntries(projects.map(project=>[project.id,project.name])),return:'Next: Photography'}};
  const builders={about:()=>'',experience:()=>'',work:workContent};
  const stories=Object.entries(builders).map(([id,build])=>{
    const root=document.createElement('section');root.id=`${id}-story`;root.className=`scroll-story ${id}-scroll`;root.setAttribute('aria-labelledby',`${id}-scroll-title`);root.setAttribute('aria-hidden','true');root.inert=true;
    root.innerHTML=`<nav class="story-nav" aria-label="${stops.find(s=>s.id===id).name} chapters"><div class="story-chapters">${chapterKeys[id].filter(key=>key!=='return').map((key,i)=>chapterButton(key,labels[id][key],i===0?'Cover':String(i).padStart(2,'0'))).join('')}</div><span class="story-current" aria-live="polite">${labels[id].intro}</span><button type="button" class="story-skip" data-next-peak="${next[id][0]}">Next peak <span aria-hidden="true">↗</span></button><span class="story-progress" aria-hidden="true"></span></nav><div class="story-shell">${build()}</div>`;
    document.querySelector('#journey').insertBefore(root,document.querySelector('#photo-story'));
    if(id==='about'||id==='experience')return createBoundBook({id,root,labels:labels[id],onSeek,onNext});
    root.querySelectorAll('[data-next-peak]').forEach(button=>button.addEventListener('click',()=>onNext(button.dataset.nextPeak)));
    return createScrollChapter({id,root,labels:labels[id],onSeek});
  });
  stories.push(createPhotoStory({onSeek,onInspect}));
  return {
    roots:stories.map(story=>story.root),
    sizes(height){stories.forEach(story=>story.prepare(height));return stories.map(story=>({id:story.id,time:stops.find(s=>s.id===story.id).end,height:story.root.offsetHeight}));},
    measure(layout,height){stories.forEach(story=>story.measure(layout.chapters.find(chapter=>chapter.id===story.id),height));},
    capture(y){return stories.map(story=>story.capture(y)).find(Boolean)||null;},
    restore(position){return stories.find(story=>story.id===(position.id||'photography'))?.restore(position)??null;},
    target(id,key){return stories.find(story=>story.id===id)?.target(key)??null;},
    focus(id,key){stories.find(story=>story.id===id)?.focus(key);},
    update(y,options){const position=stories.map(story=>story.update(y,options)).find(Boolean)||null;document.body.classList.toggle('reading-story',!!position);return position;}
  };
}
