const attached=[];
let spoken=false;
let sessionRevision=0;
const msg=ui('messages');
const initial=msg.textContent.trim();
const originalSay=say;
say=(text, kind)=>{
  originalSay(text,kind);
  if(spoken&&kind==='coach-reply'&&'speechSynthesis' in window){
    speechSynthesis.cancel();
    const reply=new SpeechSynthesisUtterance(text);
    reply.rate=.96;speechSynthesis.speak(reply);
  }
};
ui('spoken').addEventListener('click',()=>{
  if(!('speechSynthesis' in window)){ui('voice-status').textContent='Spoken replies are unavailable in this browser.';return;}
  spoken=!spoken;ui('spoken').setAttribute('aria-pressed',String(spoken));
  ui('spoken').textContent='Spoken replies '+(spoken?'on':'off');
  if(spoken)speechSynthesis.speak(new SpeechSynthesisUtterance('Spoken replies are on.'));
  else speechSynthesis.cancel();
});
function showFiles(){
  const list=ui('attachment-list');list.replaceChildren();
  for(const record of attached){
    const row=document.createElement('div');row.className='attachment';
    if(record.url){const image=document.createElement('img');image.src=record.url;image.alt='';row.append(image);}
    const name=document.createElement('span');name.textContent=record.file.webkitRelativePath||record.file.name;
    const remove=document.createElement('button');remove.type='button';remove.className='quiet';remove.textContent='Remove';
    remove.addEventListener('click',()=>{URL.revokeObjectURL(record.url||'');attached.splice(attached.indexOf(record),1);showFiles();});
    row.append(name,remove);list.append(row);
  }
}
for(const control of ['files','folder'])ui(control).addEventListener('change',event=>{
  for(const file of [...event.currentTarget.files].slice(0,Math.max(0,12-attached.length))){
    attached.push({file,url:/^image\/(png|jpeg|webp|gif)$/.test(file.type)&&file.size<=8*1024*1024?URL.createObjectURL(file):null});
  }
  if(attached.length===12)ui('voice-status').textContent='This session holds up to 12 attachments.';
  event.currentTarget.value='';showFiles();
});
const baseCoach=coach;
coach=async(text)=>{
  if(!text.trim())return;
  const revision=sessionRevision;
  if(/\b(use|read|review|from)\b.*\b(files?|notes?|attachments?|folder)\b/i.test(text)){
    const notes=await Promise.allSettled(attached.filter(({file})=>/\.(txt|md|csv|json)$/i.test(file.name)).slice(0,5).map(({file})=>file.slice(0,8192).text()));
    if(revision!==sessionRevision)return;
    const evidence=notes.filter(item=>item.status==='fulfilled').map(item=>item.value).join(' ');
    if(evidence){
      originalSay(text,'user-reply');
      const role=/mlops|machine learning|mlflow|model training/i.test(evidence)?'MLOps':
        /cybersecurity|incident response|least privilege/i.test(evidence)?'Cybersecurity':
        /devops|kubernetes|docker|ci\/cd|release/i.test(evidence)?'DevOps':null;
      if(role){
        context=role;ui('track').value=role;ui('track').dispatchEvent(new Event('change'));
        say(`Your attached text mentions skills related to ${role}. I selected that path so you can try a mission and browse relevant openings below.`,'coach-reply');
      }else say('I read the attached text locally. It did not clearly point to a supported pathway. You can choose DevOps, MLOps, or Cybersecurity.','coach-reply');
      return;
    }
    say('I can use TXT, Markdown, CSV, or JSON notes locally. Other files can stay attached for reference.','coach-reply');
  }
  baseCoach(text);
};
ui('clear-chat').addEventListener('click',()=>{
  sessionRevision++;
  if('speechSynthesis' in window)speechSynthesis.cancel();
  for(const record of attached)if(record.url)URL.revokeObjectURL(record.url);
  attached.length=0;showFiles();context=null;msg.replaceChildren();say(initial,'coach-reply');ui('voice-status').textContent='Session cleared.';
});
try{ui('remember').checked=localStorage.getItem('compass-consent')==='yes';}catch{}
ui('remember').addEventListener('change',()=>{
  try{
    if(ui('remember').checked){localStorage.setItem('compass-consent','yes');saveProgress();}
    else{localStorage.removeItem('compass-consent');localStorage.removeItem('career-sandbox-v1');}
  }catch{ui('remember').checked=false;ui('voice-status').textContent='This browser did not allow local storage.';}
});
function opportunities(){
  const role=ui('track').value, list=ui('opportunity-links');
  const query=role==='Cybersecurity'?'Security Operations SOC':role;
  ui('opportunity-note').textContent='Explore '+role+' internships and early-career roles. These searches open on the job board so you can verify current listings.';
  const providers=[
    ['LinkedIn internships','https://www.linkedin.com/jobs/search/?keywords='+encodeURIComponent(query+' internship')+'&f_E=1'],
    ['LinkedIn entry-level jobs','https://www.linkedin.com/jobs/search/?keywords='+encodeURIComponent(query)+'&f_E=2'],
    ['Indeed opportunities','https://www.indeed.com/jobs?q='+encodeURIComponent(query+' intern')]
  ];
  list.replaceChildren();
  for(const [title,url] of providers){
    const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=title;list.append(link);
  }
}
ui('track').addEventListener('change',opportunities);opportunities();

let booked=[];
try{booked=JSON.parse(sessionStorage.getItem('compass-saved'))||[];}catch{}
try{if(ui('remember').checked)booked=JSON.parse(localStorage.getItem('compass-saved'))||[];}catch{}
function drawSaved(){
  const root=ui('saved-resources');root.replaceChildren();
  if(!booked.length){const line=document.createElement('li');line.textContent='No resources saved yet.';root.append(line);return;}
  for(const item of booked){
    const li=document.createElement('li'), link=document.createElement('a'), remove=document.createElement('button');
    li.className='saved-card';
    link.href=item.href;link.textContent=item.title;link.target='_blank';link.rel='noopener noreferrer';
    const title=document.createElement('h3');title.append(link);
    const note=document.createElement('p');note.textContent=item.note||'Saved to your learning library.';
    const kind=document.createElement('span');kind.className='resource-kind';kind.textContent=item.format||'Saved resource';
    remove.type='button';remove.className='quiet';remove.textContent='Remove';remove.addEventListener('click',()=>{booked=booked.filter(entry=>entry.href!==item.href);persistSaved();drawSaved();});
    li.append(kind,title,note,remove);root.append(li);
  }
}
function persistSaved(){try{sessionStorage.setItem('compass-saved',JSON.stringify(booked));if(ui('remember').checked)localStorage.setItem('compass-saved',JSON.stringify(booked));else localStorage.removeItem('compass-saved');}catch{}}
ui('remember').addEventListener('change',persistSaved);
ui('resources').addEventListener('click',event=>{
  if(event.target.dataset.saveResource!=='yes')return;
  const link=event.target.parentElement.querySelector('a');
  if(!link||booked.some(item=>item.href===link.href))return;
  const row=event.target.closest('.resource');
  booked.push({href:link.href,title:link.textContent,note:row?.querySelector('p')?.textContent,format:row?.querySelector('.resource-kind')?.textContent});persistSaved();drawSaved();event.target.textContent='Saved';
});
function addSaveButtons(){
  for(const row of document.querySelectorAll('.resource')){
    if(row.querySelector('[data-save-resource]'))continue;
    const add=document.createElement('button');add.type='button';add.className='quiet';add.dataset.saveResource='yes';add.textContent=booked.some(item=>item.href===row.querySelector('a')?.href)?'Saved':'Save';row.append(add);
  }
}
new MutationObserver(addSaveButtons).observe(ui('resources'),{childList:true,subtree:true});
addSaveButtons();drawSaved();
function markGoal(name){const link=document.querySelector(`[data-goal="${name}"]`);if(link){link.dataset.complete='true';link.setAttribute('aria-label',link.textContent.trim()+' completed');}}
ui('conversation').addEventListener('submit',()=>{if(context)markGoal('direction');});
ui('track').addEventListener('change',()=>markGoal('direction'));
ui('mission').addEventListener('submit',()=>{
  const count=Object.keys(progress().completed).length;
  if(!count)return;
  markGoal('path');if(count===tracks[active()].length)markGoal('plan');
  const image=document.querySelector('.traveler');image?.style.setProperty('--travel',count*20+'px');image?.style.setProperty('--rise',(-count*13)+'px');
});
ui('opportunity-links').addEventListener('click',event=>{if(event.target.closest('a'))markGoal('step');});
const sky=document.querySelector('.sky');
if(!reduced&&sky){
  sky.addEventListener('pointermove',event=>{
    const box=sky.getBoundingClientRect();
    sky.style.setProperty('--parallax',((event.clientY-box.top)/box.height-.5)*37+'px');
  });
  sky.addEventListener('pointerleave',()=>sky.style.setProperty('--parallax','0px'));
}
