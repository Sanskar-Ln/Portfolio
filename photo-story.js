import {memories} from './navigation.js?v=29.1';
import {photography} from './story-data.js?v=29.1';
import {createScrollChapter} from './scroll-chapter.js?v=29.1-reveal';

export function createPhotoStory({onSeek,onInspect}){
  const root=document.querySelector('#photo-story');
  const cards=document.querySelector('#story-prints');
  const articles=document.querySelector('#story-photographs');
  const nav=document.querySelector('#story-chapters');
  memories.forEach((m,i)=>{
    const number=String(i+1).padStart(2,'0');
    cards.insertAdjacentHTML('beforeend',`<button type="button" class="story-print" data-chapter="${m.id}" aria-label="Go to ${m.title.toLowerCase()}"><img src="assets/${m.file}" alt="" width="1280" height="960"><span><small>FRAME ${number}</small><strong>${m.title}</strong></span></button>`);
    articles.insertAdjacentHTML('beforeend',`<article class="story-photograph" id="story-${m.id}" data-story-section="${m.id}" aria-labelledby="story-title-${m.id}"><figure class="story-original"><img src="assets/${m.file}" alt="${m.alt}" width="1280" height="960" loading="lazy"><figcaption><span>Original photograph</span><span>Sanskar Soni</span></figcaption></figure><div class="story-caption"><p class="eyebrow">${photography.location}</p><h3 tabindex="-1" id="story-title-${m.id}">${m.title}</h3><p>${m.description}</p><button type="button" id="inspect-${m.id}" class="story-inspect" data-inspect="${i}">View photograph</button></div></article>`);
    nav.insertAdjacentHTML('beforeend',`<button type="button" data-chapter="${m.id}" aria-label="Go to photograph ${number}, ${m.title.toLowerCase()}">${number}<span>${m.title}</span></button>`);
  });
  root.querySelectorAll('[data-inspect]').forEach(button=>button.addEventListener('click',()=>onInspect(+button.dataset.inspect,button)));
  return createScrollChapter({id:'photography',root,onSeek,labels:{intro:'The contact sheet',return:'Back to the view',...Object.fromEntries(memories.map(m=>[m.id,m.title]))}});
}
