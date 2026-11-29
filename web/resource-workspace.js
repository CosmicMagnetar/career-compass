let userResources=[], videos=[];
let filterMode='all';
try{
 filterMode=sessionStorage.getItem('compass-resource-filter')||'all';
 userResources=JSON.parse(sessionStorage.getItem('compass-user-resources')||'[]');
 if(ui('remember').checked&&!userResources.length)userResources=JSON.parse(localStorage.getItem('compass-user-resources')||'[]');
}catch{}
const starters={
 DevOps:[['youtube','Getting Started with Docker','https://www.youtube.com/watch?v=gAGEar5HQoU','Docker introduction covering a first container and a small web app.']],
 MLOps:[['youtube','Getting Started with MLflow: Dataset Tracking','https://www.youtube.com/watch?v=BoTbLWWV-wA','Learn how experiment runs can record their dataset inputs.']],Cybersecurity:[]
};
function refineResources(recommended){
 const own=userResources.filter(item=>item.role===active()).map(item=>item.row);
 const catalog=[...own,...recommended,...(starters[active()]||[]),...videos.filter(item=>item.role===active()).map(item=>item.row)];
 if(document.body.classList.contains('page-resources')&&filterMode!=='all')return catalog.filter(item=>item[0]===filterMode);
 return catalog;
}
function saveOwn(){
 try{
   sessionStorage.setItem('compass-user-resources',JSON.stringify(userResources));
   if(ui('remember').checked)localStorage.setItem('compass-user-resources',JSON.stringify(userResources));
   else localStorage.removeItem('compass-user-resources');
 }catch{}
}
ui('remember').addEventListener('change',saveOwn);
if(ui('resource-path')){
  ui('resource-path').value=active();
  ui('resource-format').value=filterMode;
  ui('resource-path').addEventListener('change',()=>{ui('track').value=ui('resource-path').value;ui('track').dispatchEvent(new Event('change'));});
  ui('resource-format').addEventListener('change',()=>{
   filterMode=ui('resource-format').value;
   try{sessionStorage.setItem('compass-resource-filter',filterMode);}catch{}
   if(filterMode==='youtube')ui('video-search').open=true;
   showResources();
  });
  ui('own-resource').addEventListener('submit',event=>{
    event.preventDefault();
    const status=ui('own-status');
    try{
      const url=new URL(ui('own-url').value);
      if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw Error('Enter a public HTTP or HTTPS URL.');
      const title=ui('own-title').value.trim();
      if(!title)throw Error('Enter a title.');
      const kind=ui('own-format').value;
      if(kind==='youtube'&&!['www.youtube.com','youtube.com','youtu.be','m.youtube.com'].includes(url.hostname))throw Error('Enter a YouTube video URL for this format.');
      if(userResources.some(item=>item.row[2]===url.href&&item.role===active()))throw Error('This resource is already in this pathway.');
      userResources.push({role:active(),row:[kind,title,url.href,'Added by you for '+active()+'.']});
      saveOwn();ui('resource-format').value=kind;ui('resource-format').dispatchEvent(new Event('change'));event.currentTarget.reset();
      status.textContent='Added to '+active()+' resources.';
    }catch(error){status.textContent=error.message;}
  });
  ui('search-videos').addEventListener('click',async()=>{
    const key=ui('youtube-key').value.trim(), status=ui('video-status');
    if(!key){status.textContent='Enter a YouTube Data API key to search.';return;}
    const roles={DevOps:'Docker GitHub Actions DevOps beginner tutorial',MLOps:'MLflow experiment tracking beginner tutorial',Cybersecurity:'defensive incident response NIST beginner cybersecurity'};
    const role=active(), button=ui('search-videos');
    ui('youtube-key').value='';button.disabled=true;status.textContent='Searching…';
    const params=new URLSearchParams({part:'snippet',type:'video',maxResults:'6',order:'relevance',safeSearch:'strict',q:roles[role],key});
    try{
      const response=await fetch('https://www.googleapis.com/youtube/v3/search?'+params,{signal:AbortSignal.timeout(13000)});
      if(!response.ok)throw Error('YouTube returned HTTP '+response.status+'. Check the API key and quota.');
      const data=await response.json();
      const plain=text=>{const t=document.createElement('textarea');t.innerHTML=text;return t.value;};
      const matches=(data.items||[]).filter(item=>/^[\w-]{11}$/.test(item.id?.videoId||'')).map(item=>({role,row:['youtube',plain(item.snippet.title),'https://www.youtube.com/watch?v='+item.id.videoId,plain(item.snippet.channelTitle)]}));
      videos=[...videos.filter(item=>item.role!==role),...matches];
      if(active()===role){ui('resource-format').value='youtube';ui('resource-format').dispatchEvent(new Event('change'));}
      status.textContent=matches.length+' video results for '+role+'.';
    }catch(error){status.textContent=error.message;}
    finally{button.disabled=false;}
  });
}
showResources();
const popup=ui('journey-dialog');
if(popup){
 const journey=[
  ['Discover','Talk through interests and pick a role to try.','direction'],
  ['Explore','Compare two career paths and see how their daily work differs.','path'],
  ['Plan','Build a 12-week schedule for the role you want to pursue.','plan']
 ];
 const islands=[...document.querySelectorAll('.island')];
 const current=Math.min(2,journey.findIndex(([, ,goal])=>!document.querySelector(`[data-goal="${goal}"][data-complete=true]`)));
 const selected=current<0?2:current;
 islands.forEach((island,i)=>{
  if(i===selected){
    island.setAttribute('aria-current','step');
    const tag=document.createElement('span');tag.className='current-step';tag.textContent='Current step';island.querySelector('.checkpoint').append(tag);
  }
  island.addEventListener('click',event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey||typeof popup.showModal!=='function')return;
    event.preventDefault();
    const [name,detail]=journey[i];
    ui('journey-dialog-title').textContent=name;
    ui('journey-dialog-text').textContent=detail;
    const link=ui('journey-dialog-link');link.href=island.href;link.textContent='Continue to '+name;
    popup.showModal();
  });
 });
}
