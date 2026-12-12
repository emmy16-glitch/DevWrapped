const fmt=n=>Number(n||0).toLocaleString();
const months='January February March April May June July August September October November December'.split(' ');
export function slides(r){
 const total=r.stats.total, peak=Math.max(0,...r.stats.months);
 const projectsHidden=r.visibility?.projects===false, skillsHidden=r.visibility?.skills===false;
 const top=projectsHidden?null:[...r.repos].sort((a,b)=>(b.activity??b.commits??0)-(a.activity??a.commits??0))[0];
 const archetype=r.ai?.archetype||'The Builder';
 const projectCount=projectsHidden?'Hidden':fmt(r.repos.length);
 return [
  {tone:'mint',label:'01 / THE OPENING',title:`Hey, ${r.user.name||r.user.login}.`,body:'A year of ideas, experiments and things you made real.',tags:['DEVWRAPPED 2026']},
  {tone:'lilac',label:'02 / THE RHYTHM',number:fmt(total),title:'Contributions.',body:peak?`${months[r.stats.months.indexOf(peak)]} was your busiest month, with ${fmt(peak)} contributions.`:'No recorded contributions in this report.',tags:[`${fmt(r.stats.active)} active days`,`${fmt(r.stats.longest)} day longest streak`]},
  {tone:'peach',label:'03 / THE BUILD',number:projectCount,title:'Projects in your universe.',body:projectsHidden?'The owner chose not to share project details in this public Wrapped.':top?`Your most active project in this report: ${top.name}.`:'No qualifying public projects were found.',tags:projectsHidden?[]:[...new Set([...(r.ai?.projects||[]).map(p=>p.category),...r.repos.map(p=>p.category)].filter(Boolean))].slice(0,5)},
  {tone:'cream',label:'04 / THE STACK',title:skillsHidden?'Technology details hidden.':r.languages[0]?.[0]||'Still exploring.',body:skillsHidden?'The owner chose not to share technology signals in this public Wrapped.':r.languages.length?'Your most frequent primary repository language.':'No primary language data available.',tags:skillsHidden?[]:r.languages.slice(0,6).map(([n,v])=>`${n} · ${v}`)},
  {tone:'blue',label:'05 / THE GROWTH',number:skillsHidden?'Hidden':fmt(r.skills.length),title:'Technology signals.',body:skillsHidden?'The owner chose not to share technology signals in this public Wrapped.':'These are supported by public repository evidence, not proof of mastery or when you learned them.',tags:skillsHidden?[]:r.skills.slice(0,7).map(s=>s.name)},
  {tone:'mint',label:'06 / THE IDENTITY',title:archetype,body:r.ai?.story||'Your public GitHub activity tells one part of your developer story.',tags:['YOUR BUILDER DNA']},
  {tone:'lilac',label:'07 / WHAT’S NEXT',title:'Hello, 2027.',body:r.ai?.roadmap?.[0]||'Choose one project to deepen, document and share.',tags:(r.ai?.roadmap||[]).slice(1,3)},
  {tone:'peach',label:'08 / THE FINALE',title:'You made it.',body:'Your code is part of your story. Share your year and let others explore what you built.',tags:[`@${r.user.login}`,`${fmt(total)} contributions`,...(projectsHidden?[]:[`${fmt(r.repos.length)} projects`])]}
 ];
}
