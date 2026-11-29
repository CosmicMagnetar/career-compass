const tracks={
  DevOps:[
    ['Release safety','A new release doubles checkout errors in the canary. What do you do first?',['Promote the release','Stop rollout and restore the last healthy version','Restart every service'],1,'Contain impact, then compare the canary with the baseline.'],
    ['CI reliability','A build works on your laptop but fails in CI. What gives the most reproducible fix?',['Pin and install dependencies from the lockfile','Rerun until it passes','Skip the failing job'],0,'Pinning the environment reduces differences between machines.']],
  MLOps:[
    ['Model comparison','A new model beats the baseline. What do you check before promoting it?',['Only its training accuracy','Whether its file is smaller','Same held-out split, relevant slices, and saved run configuration'],2,'Compare on the same data and keep enough metadata to reproduce the result.'],
    ['Drift monitoring','Prediction quality drops while inputs shift. What is your next move?',['Force a daily retrain','Compare recent labeled performance and input distributions to the reference','Increase the batch size'],1,'Investigate the change and confirm its impact before deciding on retraining.']],
  Cybersecurity:[
    ['Incident triage','A managed laptop unexpectedly connects to an unknown destination. What is a sound first response?',['Isolate the device using the approved process and preserve logs','Delete its logs','Post the username publicly'],0,'Contain the suspected incident and preserve evidence for the response team.'],
    ['Access control','A backup service needs read access to one folder. Which access should it get?',['Full administrator','A shared personal login','A dedicated identity with access limited to that folder'],2,'Least privilege limits impact if the identity is compromised.']]
};
const links={
  DevOps:[['short','GitHub Skills: Hello GitHub Actions','https://github.com/skills/hello-github-actions','Use as a short lesson series'],['long','Google Cloud DevOps and SRE learning path','https://www.cloudskillsboost.google/paths/20','Use as a multi-hour course path'],['docs','GitHub Actions quickstart','https://docs.github.com/en/actions/writing-workflows/quickstart','Read and reproduce the first workflow']],
  MLOps:[['short','MLflow Quickstart','https://mlflow.org/docs/latest/ml/getting-started/quickstart/','Take one exercise at a time'],['long','Made With ML MLOps course','https://madewithml.com/courses/mlops/','Use as a multi-hour guided course'],['docs','MLflow Getting Started','https://mlflow.org/docs/latest/getting-started/','Read tracking and model lifecycle documentation']],
  Cybersecurity:[['short','CISA Secure Our World','https://www.cisa.gov/secure-our-world','Take one defensive topic per session'],['long','Cisco Introduction to Cybersecurity','https://www.netacad.com/courses/introduction-to-cybersecurity','Use as a multi-hour beginner course'],['docs','NIST Incident Response Recommendations','https://csrc.nist.gov/pubs/sp/800/61/r3/final','Read the overview before diving into controls']]
};
const gapLinks={
  'Release safety':['Kubernetes deployment rollback','https://kubernetes.io/docs/concepts/workloads/controllers/deployment/#rolling-back-a-deployment'],
  'CI reliability':['GitHub Actions quickstart','https://docs.github.com/en/actions/writing-workflows/quickstart'],
  'Model comparison':['MLflow model evaluation','https://mlflow.org/docs/latest/ml/evaluation/'],
  'Drift monitoring':['Google Cloud Model Monitoring overview','https://cloud.google.com/vertex-ai/docs/model-monitoring/overview'],
  'Incident triage':['NIST Incident Response Recommendations','https://csrc.nist.gov/pubs/sp/800/61/r3/final'],
  'Access control':['NIST guide to least privilege','https://csrc.nist.gov/glossary/term/least_privilege']
};
let saved={};
try{saved=JSON.parse(sessionStorage.getItem('compass-learning'))||{};}catch{}
try{if(localStorage.getItem('compass-consent')==='yes')saved=JSON.parse(localStorage.getItem('career-sandbox-v1'))||{}}catch{}
const byId=id=>document.getElementById(id);
const active=()=>byId('track').value;
function progress(){return saved[active()]??={completed:{},formats:{},index:0,pace:15,format:'auto'};}
function saveProgress(){try{sessionStorage.setItem('compass-learning',JSON.stringify(saved));if(localStorage.getItem('compass-consent')!=='yes')return;localStorage.setItem('career-sandbox-v1',JSON.stringify(saved));}catch{}}
function showResources(){
  const state=progress(), values=links[active()], preference=byId('format').value;
  const pace=Number(byId('pace').value)||15;
  const fallback=pace<=25?'short':pace>=120?'long':'docs';
  const ranked=[...values].sort((a,b)=>{
    const grade=key=>preference==='auto'?(state.formats[key]||0)*4+Number(key===fallback):Number(key===preference);
    return grade(b[0])-grade(a[0]);
  });
  const top=ranked[0][0];
  byId('resource-reason').textContent=preference==='auto'
    ? state.formats[top]>0?'Ranked first from your recent resource choices and feedback.':'Ranked for your current session length. Choices and feedback will personalize the order.'
    :'Showing your selected format first.';
  const root=byId('resources');root.replaceChildren();
  if(state.gap){
    const line=document.createElement('p'), gapLink=document.createElement('a');
    const [title,url]=gapLinks[state.gap];
    gapLink.textContent=title;gapLink.href=url;gapLink.target='_blank';gapLink.rel='noopener noreferrer';
    line.append('Review '+state.gap.toLowerCase()+' · ',gapLink);root.append(line);
  }
  const visible=typeof refineResources==='function'?refineResources(ranked):ranked;
  if(!visible.length){const empty=document.createElement('p');empty.textContent='No resources match this format and pathway yet. Add a resource or search for a video above.';root.append(empty);}
  for(const [key,title,url,note] of visible){
    const row=document.createElement('article');row.className='resource';row.dataset.resourceKind=key;
    const link=document.createElement('a');link.textContent=title;link.href=url;link.target='_blank';link.rel='noopener noreferrer';
    link.addEventListener('click',()=>record(key,1));
    const detail=document.createElement('p');detail.className='small';detail.textContent=note;
    const kind=document.createElement('span');kind.className='resource-kind';
    kind.textContent=({short:'Short lesson',long:'Course',docs:'Documentation',youtube:'YouTube video'})[key]||key;
    const heading=document.createElement('h3');heading.append(link);row.append(kind,heading,detail);
    for(const [label,value]of [['Helpful',3],['Less useful',-3]]){
      const button=document.createElement('button');button.type='button';button.className='secondary';button.textContent=label;
      button.addEventListener('click',()=>{record(key,value);showResources();});
      row.append(button);
    }
    root.append(row);
  }
}
function record(key,value){
  const state=progress();state.formats[key]=(state.formats[key]||0)+value;saveProgress();
}
function renderMission(){
  const state=progress(), missions=tracks[active()];
  const [,question,options]=missions[state.index];
  const target=byId('challenge');target.replaceChildren();
  const legend=document.createElement('legend');legend.textContent=question;target.append(legend);
  options.forEach((option,i)=>{
    const label=document.createElement('label');label.className='choice';
    const input=document.createElement('input');input.type='radio';input.name='decision';input.value=i;input.required=true;
    label.append(input,option);target.append(label);
  });
  byId('mission-feedback').textContent='';
  byId('progress').textContent=Object.keys(state.completed).length+' of '+missions.length+' missions cleared';
}
function showDraft(){
  const state=progress();
  const last=Object.keys(state.completed).at(-1);
  const draft=byId('draft');
  draft.value=last===undefined?'':('I’m exploring '+active()+'. In a simulated practice mission, I worked through '+tracks[active()][last][0].toLowerCase()+'. My takeaway: '+tracks[active()][last][4]+'\n\nNext I’ll practise this on a small project and share what I can reproduce.\n\n[Add your own result or project link.]');
}
function renderTrack(){
  const state=progress();byId('format').value=state.format;byId('pace').value=state.pace;
  renderMission();showResources();showDraft();
}
byId('track').addEventListener('change',renderTrack);
for(const id of ['pace','format'])byId(id).addEventListener('change',()=>{
  const state=progress();state.pace=Math.min(480,Math.max(5,Number(byId('pace').value)||15));byId('pace').value=state.pace;
  state.format=byId('format').value;saveProgress();showResources();
});
byId('more').addEventListener('click',()=>{const state=progress();state.index=(state.index+1)%tracks[active()].length;saveProgress();renderMission();});
byId('mission').addEventListener('submit',event=>{
  event.preventDefault();
  const state=progress(), [skill,,,correct,explanation]=tracks[active()][state.index];
  const selected=Number(new FormData(event.currentTarget).get('decision'));
  if(selected===correct){
    const newlyCleared=!state.completed[state.index];state.completed[state.index]=true;saveProgress();
    byId('progress').textContent=Object.keys(state.completed).length+' of '+tracks[active()].length+' missions cleared';
    if(newlyCleared)showDraft();
  }
  if(selected!==correct)state.gap=skill;
  else if(state.gap===skill)delete state.gap;
  saveProgress();showResources();
  byId('mission-feedback').textContent=(selected===correct?'Mission cleared. ':'Skill to revisit: '+skill+'. ')+explanation;
});
renderTrack();
