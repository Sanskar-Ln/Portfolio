import {pages,profile,photography} from './story-data.js?v=29.1';
const label=text=>`<p class="book-label">${text}</p>`;
const title=text=>`<h3 tabindex="-1">${text}</h3>`;
const paragraph=text=>`<p>${text}</p>`;
const photo=`<figure class="book-photo"><img src="assets/mountains-wide-original.jpeg" width="1280" height="960" alt="Snow-covered mountains above layers of cloud and distant ridges."><figcaption>${photography.location}</figcaption></figure>`;
const ending=(destination,name)=>({key:'return',left:[label('Beyond these pages'),title('The next<br><em>chapter.</em>'),paragraph(`Keep scrolling to return to the mountains and explore ${name.toLowerCase()}.`)],right:[label('Next on the horizon'),title(name),`<button class="book-link" data-next-peak="${destination}">Go to ${name}</button>`]});

export function bookChapters(id){
 if(id==='about')return [
  {key:'intro',left:[label('Field notes'),title('Hi, I’m<br><em>Sanskar.</em>'),paragraph(profile.role),paragraph(profile.interest),'<p class="book-signature" aria-hidden="true">ss.</p>'],right:[label('At the desk'),title('Making things<br><em>clearer.</em>'),paragraph(profile.body),paragraph(profile.engineering)]},
  {key:'perspective',left:[label('Where it began'),title('A camera,<br>since <em>childhood.</em>'),paragraph(profile.photography)],right:[photo,title('Beyond code<br>and cameras.'),paragraph(profile.interests)]},
  {key:'contact',left:[label('Keep in touch'),title('Have something<br>in <em>mind?</em>'),paragraph('I’d love to hear it.'),`<a class="book-link book-email" href="mailto:${profile.email}">${profile.email}</a>`],right:[label('Find me here'),`<a class="book-link" href="${profile.github}" target="_blank" rel="noopener noreferrer">GitHub</a>`,`<a class="book-link" href="${profile.linkedin}" target="_blank" rel="noopener noreferrer">LinkedIn</a>`,'<a class="book-link" href="assets/Sanskar_resume.pdf" download>Résumé</a>',`<p class="book-pencil">${profile.name}<br>Engineer & photographer</p>`]},ending('experience','Experience')
 ];
 return [
  {key:'intro',left:[label('The career album'),title('Along<br>the <em>way.</em>'),paragraph(pages[0].body)],right:[label('2024 — now'),...pages.slice(1).map((p,i)=>`<button class="book-index" data-chapter="${['locobuzz','decorait','nestara'][i]}"><span>${p.date}</span><strong>${p.company}</strong><small>${p.role}</small></button>`)]},
  ...pages.slice(1).map((p,i)=>({key:['locobuzz','decorait','nestara'][i],left:[label(p.chapter),`<div class="book-role-card"><span class="book-label">${p.date}</span>${title(p.company)}<p>${p.role}</p></div>`],right:[label('The work'),title(p.heading),paragraph(p.body),`<p class="book-tags">${p.note}</p>`]})),ending('work','Selected work')
 ];
}
