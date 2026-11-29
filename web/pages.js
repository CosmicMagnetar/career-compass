const descriptions={
  DevOps:'Make software releases reliable. Start with a canary rollback, then practise reproducible builds.',
  MLOps:'Keep a machine learning model useful after training. Start with a fair model comparison, then investigate drift.',
  Cybersecurity:'Protect systems and respond to incidents. Start with defensive triage, then apply least privilege.'
};
try {
  const last=sessionStorage.getItem('compass-role');
  if(Object.hasOwn(tracks,last)){ui('track').value=last;ui('track').dispatchEvent(new Event('change'));}
  ui('track').addEventListener('change',()=>sessionStorage.setItem('compass-role',active()));
  const previous=JSON.parse(sessionStorage.getItem('compass-goals')||'[]');
  previous.forEach(markGoal);
  const goals=document.querySelector('[aria-label="My goals"]');
  new MutationObserver(()=>{
    const done=[...goals.querySelectorAll('[data-complete=true]')].map(node=>node.dataset.goal);
    sessionStorage.setItem('compass-goals',JSON.stringify(done));
  }).observe(goals,{attributes:true,subtree:true,attributeFilter:['data-complete']});
}catch{}
if(ui('compare-a')){
  function comparePaths(){
    const target=ui('compare-results');target.replaceChildren();
    for(const value of new Set([ui('compare-a').value,ui('compare-b').value])){
      const row=document.createElement('article'),title=document.createElement('h2'),description=document.createElement('p'),link=document.createElement('a');
      title.textContent=value;description.textContent=descriptions[value];link.href='prepare.html';link.textContent='Try a '+value+' mission';
      link.addEventListener('click',()=>{try{sessionStorage.setItem('compass-role',value);}catch{}});row.append(title,description,link);target.append(row);
    }
  }
  for(const id of ['compare-a','compare-b'])ui(id).addEventListener('change',comparePaths);
  comparePaths();
}
if(ui('build-plan')){
  ui('plan-role').value=active();
  ui('build-plan').addEventListener('click',()=>{
    if(!ui('weekly').reportValidity())return;
    const role=ui('plan-role').value,h=Number(ui('weekly').value);
    if(!Number.isInteger(h)||h<1||h>40)return;
    const original=tracks[role], target=ui('plan-list');target.replaceChildren();
    for(const [weeks,task] of [
      ['Weeks 1–4','Practise '+original[0][0].toLowerCase()+' and write up one decision you made.'],
      ['Weeks 5–8','Practise '+original[1][0].toLowerCase()+' and document a second example.'],
      ['Weeks 9–12','Combine both into a small portfolio project, request feedback, and identify three openings to explore.']
    ]){
      const item=document.createElement('li');item.textContent=weeks+' · '+h+' hours/week · '+task;target.append(item);
    }
    markGoal('plan');
  });
}
if(ui('grow-mission')){
  const menu=ui('grow-mission');
  const options=Object.entries(saved).flatMap(([role,state])=>Object.keys(state.completed||{}).map(i=>[role,i]));
  for(const [role,i] of options){const option=document.createElement('option');option.value=role+':'+i;option.textContent=role+' · '+tracks[role][i][0];menu.append(option);}
  const fill=()=>{
    if(!menu.value){ui('grow-draft').placeholder='Clear a mission in Prepare to draft a post.';return;}
    const [role,i]=menu.value.split(':');
    const [name,,,,takeaway]=tracks[role][i];
    ui('grow-draft').value='I’m exploring '+role+' and worked through a simulated mission on '+name.toLowerCase()+'. '+takeaway+'\n\n[Add evidence from your own practice before posting.]';
  };
  menu.addEventListener('change',fill);fill();
}
if(ui('profile-progress')){
  for(const [role,list] of Object.entries(tracks)){
    const li=document.createElement('li');li.textContent=role+' · '+Object.keys(saved[role]?.completed||{}).length+' / '+list.length+' missions cleared';ui('profile-progress').append(li);
  }
  const remember=ui('profile-remember');remember.checked=ui('remember').checked;
  remember.addEventListener('change',()=>{ui('remember').checked=remember.checked;ui('remember').dispatchEvent(new Event('change'));});
}
const stage=document.querySelector('.journey-stage');
const avatar=ui('journey-avatar');
if(stage&&avatar){
  const done=Math.min(3,document.querySelectorAll('[data-goal][data-complete=true]').length);
  requestAnimationFrame(()=>{
    stage.style.setProperty('--route-left',(-done*13)+'px');
    stage.style.setProperty('--rider-left',(-3+done*18)+'%');
    stage.style.setProperty('--rider-bottom',(13+done*16)+'%');
  });
  if(!reduced){
    stage.addEventListener('pointermove',event=>{
      const box=stage.getBoundingClientRect();
      stage.style.setProperty('--px',((event.clientX-box.left)/box.width-.5)*30+'px');
      stage.style.setProperty('--py',((event.clientY-box.top)/box.height-.5)*23+'px');
    });
    stage.addEventListener('pointerleave',()=>{stage.style.setProperty('--px','0px');stage.style.setProperty('--py','0px');});
  }
}
const music=ui('pathway-music'), musicButton=ui('music-toggle');
let optedIn=false, audio, buffer, source, startTime=0, offset=0, pending=false;
try{
  optedIn=sessionStorage.getItem('compass-music')==='on';
  offset=Number(sessionStorage.getItem('compass-music-time'))||0;
}catch{}
function playing(){return Boolean(source)||!music.paused;}
function musicLabel(){
  musicButton.textContent=playing()?'Music on':'Music off';
  musicButton.setAttribute('aria-pressed',String(playing()));
}
music.volume=.42;
async function startMusic(){
  if(pending||playing())return;
  pending=true;musicButton.disabled=true;
  try{
    if(window.AudioContext){
      audio??=new AudioContext();
      await audio.resume();
      if(audio.state!=='running')return;
      if(!buffer){
        const file=await fetch(music.src);
        if(!file.ok)throw Error('Audio unavailable');
        buffer=await audio.decodeAudioData(await file.arrayBuffer());
      }
      const gain=audio.createGain();gain.gain.value=.42;gain.connect(audio.destination);
      source=audio.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(gain);
      offset%=buffer.duration;source.start(0,offset);startTime=audio.currentTime;
    }else{
      music.currentTime=offset;
      await music.play();
    }
    try{sessionStorage.setItem('compass-music','on');}catch{}
  }catch{musicButton.textContent='Music unavailable';return;}
  finally{pending=false;musicButton.disabled=false;}
  musicLabel();
}
function pauseMusic(){
  if(source){offset=(offset+audio.currentTime-startTime)%buffer.duration;source.stop();source.disconnect();source=null;}
  else if(!music.paused){offset=music.currentTime;music.pause();}
  try{sessionStorage.setItem('compass-music-time',String(offset));}catch{}
}
musicButton.addEventListener('click',()=>{
  if(!playing()){startMusic();return;}
  pauseMusic();
  try{sessionStorage.removeItem('compass-music');}catch{}
  musicLabel();
});
if(optedIn){
  // Browsers may require another gesture on a full page navigation.
  const resume=()=>startMusic();
  document.addEventListener('pointerdown',event=>{if(event.isTrusted&&event.target!==musicButton)resume();},{once:true});
}
addEventListener('pagehide',pauseMusic);
