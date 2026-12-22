export const pages=[
  {date:'2024 — now',company:'Along the way.',role:'Sanskar Soni · Software Engineer',chapter:'An engineering journey',heading:'Learning by building.',body:'From learning an existing codebase to building financial systems. Three roles that have shaped how I work.',note:'Testing · Product development · Fintech'},
  {date:'February — August 2024',company:'Locobuzz',role:'Software Engineer',chapter:'My first role',heading:'Learning the foundations.',body:'I worked on test automation, manual testing, and debugging issues in an existing codebase. My first professional role taught me how to understand an established system, investigate problems, and work closely with a team.',note:'Test automation · Manual testing · Debugging'},
  {date:'September 2024 — May 2025',company:'Decorait',role:'Software Engineer',chapter:'Building with a team',heading:'From requirements to features.',body:'I worked on backend APIs, payments, and payouts, updating data models and building features around business requirements. My work also included scheduled jobs, realtime features, LLM integrations, and AWS. Alongside development, I helped clarify requirements, propose technical solutions, and coordinate work across the team.',note:'Backend APIs · Payments · Realtime · LLMs · AWS'},
  {date:'June 2025 — Present',company:'Nestara',role:'Senior Software Engineer',chapter:'My current role',heading:'Clarity in financial data.',body:'I work on backend systems for credit profiles and loan analysis. I integrate CIBIL and Experian data into a single credit profile and build analysis for balance transfers, top-ups, and a broader understanding of borrowers’ financial profiles.',note:'Credit profiles · Loan analysis · Fintech'}
];

export const projects=[
  {id:'credit-profiles',name:'Credit profiles',context:'Nestara · Backend engineering',heading:'Two bureaus. One credit profile.',lead:'CIBIL and Experian reports use different field names and structures, making their information difficult to use together.',work:'I mapped both reports into a common format, bringing their data into a single credit profile. I also work on loan analysis for balance transfers and top-ups.',outcome:'A consistent credit profile for balance-transfer and top-up analysis, alongside further analysis of the borrower’s financial profile.',outcomeLabel:'What it enables',stack:'Credit data · Backend systems · Loan analysis'},
  {id:'haat-bazaar',name:'Haat Bazaar',context:'Client project · E-commerce platform',heading:'Haat Bazaar',lead:'A professional e-commerce platform built for a client by a team of two.',work:'I developed authentication, product and inventory management, and backend APIs. I also worked on business requirements, client communication, and design. My friend contributed to design and developed the frontend.',outcome:'We handed the completed platform over to the client.',outcomeLabel:'The result',stack:'Authentication · Inventory · Backend APIs',note:'It was our first project, with plenty of nights spent working through bugs together. The shared motivation and enjoyment of building something together made it memorable.'}
];

export const profile={
 name:'Sanskar Soni',
 role:'A software engineer working in fintech.',
 interest:'A photographer since childhood.',
 body:'I help build systems that give people a clearer understanding of their mortgages and finances.',
 engineering:'I enjoy writing code, solving problems, and figuring out how the pieces of a system fit together.',
 photography:'My dad was a photographer, and I’d join him at weddings, occasionally borrowing his camera to take a few shots. I’d also sit beside him while he edited photos, watching and trying to understand the process. Those moments drew me into photography.',
 interests:'Football, music, and anime.',
 email:'sanskarsoni89@gmail.com',github:'https://github.com/sanskarsoni',linkedin:'https://linkedin.com/in/sanskarsoni51'
};

export const photography={
 title:'Tungnath & Chandrashila',
 location:'Tungnath · Chandrashila',
 body:'Three frames from one trip. The mountain views left me mesmerised.'
};

export const chapterKeys={
 about:['intro','perspective','contact','return'],
 experience:['intro','locobuzz','decorait','nestara','return'],
 work:['intro',...projects.map(project=>project.id),'return'],
 photography:['intro','wide','closer','detail','return']
};
