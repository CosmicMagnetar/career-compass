const element = id => document.getElementById(id);
function terms(text) {
  const words = (text.toLowerCase().match(/[a-z]+/g) || []).filter(word => !DATA.stop.includes(word));
  const phrases = words.slice(1).map((word, i) => words[i] + ' ' + word);
  return [...words, ...phrases].reduce((counts, word) => counts.set(word, (counts.get(word) || 0) + 1), new Map());
}
const corpus = Object.entries(DATA.roles).map(([role,[summary,skills]]) => terms(role+' '+summary+' '+Object.keys(skills).join(' ')));
const weights = new Map([...new Set(corpus.flatMap(doc => [...doc.keys()]))].map(word =>
  [word, Math.log((1+corpus.length)/(1+corpus.filter(doc=>doc.has(word)).length))+1]));
const vec = counts => new Map([...counts].filter(([word])=>weights.has(word))
  .map(([word,count]) => [word,(1+Math.log(count))*weights.get(word)]));
const norm = vector => Math.hypot(...vector.values());
const {sample} = DATA;
element('interests').value = sample.interests;
element('skills').value = JSON.stringify(sample.skills,null,2);
element('hours').value = sample.hours_per_week;
function showCareer() {
  const out = element('career-result');
  out.replaceChildren();
  try {
    const raw = JSON.parse(element('skills').value);
    const hours = Number(element('hours').value);
    const interests = element('interests').value.trim();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !Number.isInteger(hours) || hours < 1 || hours > 40) throw Error('Use a skill-to-level object and 1–40 study hours per week.');
    const skills = new Map();
    for (const [name,level] of Object.entries(raw)) {
      if (!Number.isInteger(level)||level<0||level>3) throw Error('Each skill level must be an integer from 0 to 3.');
      const key = name.trim().toLowerCase();
      const canonical = Object.hasOwn(DATA.aliases,key) ? DATA.aliases[key] : key;
      skills.set(canonical,Math.max(skills.get(canonical)||0,level));
    }
    if (!interests && !Array.from(skills.values()).some(Boolean)) throw Error('Add an interest or a practised skill.');
    const query = vec(terms(interests));
    const results = Object.entries(DATA.roles).map(([role,[,required]], i) => {
      const list = Object.entries(required);
      const coverage = list.reduce((sum,[key,value]) => sum+Math.min(skills.get(key)||0,value),0) / list.reduce((sum,[,v])=>sum+v,0);
      const doc = vec(corpus[i]);
      const interest = norm(query) ? [...doc].reduce((sum,[word,value])=>sum+(query.get(word)||0)*value,0)/(norm(query)*norm(doc)) : 0;
      const gaps = list.map(([key,value])=>[key,value-(skills.get(key)||0)])
        .filter(([,gap])=>gap>0).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
      return {role,coverage,gaps,rank:.65*coverage+.35*interest};
    }).sort((a,b)=>b.rank-a.rank||a.role.localeCompare(b.role));
    for (const entry of results.slice(0,3)) {
      const title=document.createElement('h3');
      title.textContent=entry.role+' · '+Math.round(entry.coverage*100)+'% skill coverage';
      const list=document.createElement('ul');
      let used=0;
      for(const [skill,gap] of entry.gaps) {
        const item=document.createElement('li');
        const start=Math.floor(used/hours)+1;
        used+=gap*3;
        const end=Math.ceil(used/hours);
        item.textContent=(start===end?'Week '+start:'Weeks '+start+'–'+end)+' · '+skill+' · '+DATA.projects[skill];
        list.append(item);
      }
      if (!entry.gaps.length) list.textContent='You meet the current skill targets.';
      out.append(title,list);
    }
  } catch(error) {out.textContent=error.message;}
}
element('profile-form').addEventListener('submit',event=>{event.preventDefault();showCareer();});
showCareer();

const roadmap = element('learning-roadmap');
if (roadmap && location.hash === '#learning-roadmap') {
  roadmap.open = true;
}
