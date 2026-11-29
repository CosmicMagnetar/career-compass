const ui=id=>document.getElementById(id);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let context=null;
function say(text,kind){
  const line=document.createElement('p');line.className=kind+' reveal';line.textContent=text;
  ui('messages').append(line);ui('messages').scrollTop=ui('messages').scrollHeight;
}
function coach(text){
  const q=text.trim();
  if(!q)return;
  say(q,'user-reply');
  const suggested=/^compare two career paths$/i.test(q)?['explore.html','Compare roles','Compare what you would do in two roles before picking a mission.']: /^create a 3-month plan$/i.test(q)?['plan.html','Build a 12-week plan','Choose a target and weekly pace. I’ll turn that into a 12-week plan.']: /^explore career options$/i.test(q)?['explore.html','Explore roles','Explore DevOps, MLOps, and defensive cybersecurity side by side.']:null;
  if(suggested){say(suggested[2],'coach-reply');const link=document.createElement('a');link.href=suggested[0];link.textContent=suggested[1];ui('messages').append(link);return;}
  const mention=/mlops|machine learning|train(?:ing)? models?|model drift|data science/i.test(q)?'MLOps':
    /cyber|security|soc analyst|incident|phishing/i.test(q)?'Cybersecurity':
    /devops|docker|kubernetes|deploy|sre|ci\/cd|cloud|infrastructure/i.test(q)?'DevOps':null;
  const pace=q.match(/(\d+)\s*(min(?:ute)?s?|hours?|hrs?)\b/i);
  const preference=/docs|documentation|reading/i.test(q)?'docs':/short (videos?|lessons?)|bite.sized/i.test(q)?'short':/long (videos?|courses?)|full course/i.test(q)?'long':null;
  const known=mention||context;
  if(known){
    context=known;ui('track').value=known;ui('track').dispatchEvent(new Event('change'));
    if(pace){ui('pace').value=Number(pace[1])*(/^h/i.test(pace[2])?60:1);ui('pace').dispatchEvent(new Event('change'));}
    if(preference){ui('format').value=preference;ui('format').dispatchEvent(new Event('change'));}
    const mission=tracks[known][progress().index][0];
    say(`Start with ${mission.toLowerCase()} in ${known}. Try one decision, get feedback, and follow the resource at the top of your mission. ${pace?'I adjusted the study time you mentioned.':''}`,'coach-reply');
    const move=document.createElement('a');move.href='path.html';move.textContent='Open your mission';move.className='reveal';
    ui('messages').append(move);ui('messages').scrollTop=ui('messages').scrollHeight;
  }else{
    say(/python|data|analytics/i.test(q)
      ? 'If you enjoy Python and data, try MLOps to see what it takes to operate a model after training. Pick MLOps below to start.'
      : 'Here are three ways to explore. Try DevOps for reliable releases, MLOps for model operations, or Cybersecurity for defensive investigations. Pick whichever sounds interesting.',
    'coach-reply');
  }
}
ui('conversation').addEventListener('submit',event=>{event.preventDefault();coach(ui('message').value);ui('message').value='';});
document.querySelectorAll('[data-prompt]').forEach(button=>button.addEventListener('click',()=>coach(button.dataset.prompt)));
const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
ui('voice').addEventListener('click',()=>{
  if(!Speech){ui('voice-status').textContent='Voice input is unavailable in this browser. You can type instead.';return;}
  if(!window.confirm('Use your microphone for dictation? Your browser may use a speech recognition service.'))return;
  try{
    const recognition=new Speech();recognition.lang=navigator.language||'en-US';
    recognition.onstart=()=>ui('voice-status').textContent='Listening…';
    recognition.onresult=event=>{ui('message').value=event.results[0][0].transcript;ui('voice-status').textContent='Review your transcript, then send.';};
    recognition.onerror=()=>ui('voice-status').textContent='Dictation did not complete. You can type instead.';
    recognition.start();
  }catch{ui('voice-status').textContent='Could not start dictation. You can type instead.';}
});
for(const link of document.querySelectorAll('a[href^="#"]'))link.addEventListener('click',()=>{
  if(reduced)return;
  const target=document.querySelector(link.getAttribute('href'));
  target?.animate([{opacity:.82,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});
});
