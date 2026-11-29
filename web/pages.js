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
const music = ui('pathway-music');
const musicButton = ui('music-toggle');
let musicEnabled = false;
let musicOffset = 0;
let musicAttempt = 0;

try {
  musicEnabled = sessionStorage.getItem('compass-music') === 'on';
  musicOffset = Math.max(0, Number(sessionStorage.getItem('compass-music-time')) || 0);
} catch {}

music.volume = .42;

function setMusicLabel(label, enabled) {
  musicButton.textContent = label;
  musicButton.setAttribute('aria-pressed', String(enabled));
}

function rememberMusicPosition() {
  try {
    sessionStorage.setItem('compass-music-time', String(music.currentTime));
  } catch {}
}

async function startMusic() {
  const attempt = ++musicAttempt;
  setMusicLabel('Music on', true);
  try {
    await music.play();
  } catch (error) {
    if (attempt !== musicAttempt) return;
    setMusicLabel(error.name === 'NotAllowedError' ? 'Resume music' : 'Music unavailable', false);
  }
}

musicButton.addEventListener('click', () => {
  if (musicButton.getAttribute('aria-pressed') === 'true') {
    ++musicAttempt;
    music.pause();
    rememberMusicPosition();
    musicEnabled = false;
    setMusicLabel('Music off', false);
  } else {
    musicEnabled = true;
    startMusic();
  }
  try {
    sessionStorage.setItem('compass-music', musicEnabled ? 'on' : 'off');
  } catch {}
});

if (musicOffset) music.currentTime = musicOffset;
if (musicEnabled) startMusic();
addEventListener('pagehide', rememberMusicPosition);
addEventListener('pageshow', event => {
  if (!event.persisted) return;
  try {
    musicEnabled = sessionStorage.getItem('compass-music') === 'on';
    music.currentTime = Number(sessionStorage.getItem('compass-music-time')) || 0;
  } catch {}
  if (musicEnabled) startMusic();
  else {
    ++musicAttempt;
    music.pause();
    setMusicLabel('Music off', false);
  }
});
