'use strict';
const Feedback=(()=>{
  let prefs={sound:true,haptics:true},audio;
  try{Object.assign(prefs,JSON.parse(localStorage.getItem('pip-feedback-v1')||'{}'))}catch{}
  const notes={select:[523],place:[440,659],clear:[523,659,880],invalid:[165],win:[523,659,784,1047],lost:[392,311,261]};
  function prepareSound(){
    if(!prefs.sound)return;
    try{
      audio??=new AudioContext();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
    }catch{}
  }
  function play(kind){
    if(prefs.haptics&&kind!=='select'){
      try{if(window.PipTouch)PipTouch.pulse(kind==='clear'||kind==='win');else navigator.vibrate?.(kind==='invalid'?12:20)}catch{}
    }
    if(!prefs.sound)return;
    if(['win','lost','hint'].includes(kind)){accent(kind,region);return}
    try{
      audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});
      for(const [i,hz] of notes[kind].entries()){
        const start=audio.currentTime+i*.075,osc=audio.createOscillator(),gain=audio.createGain();
        osc.type=kind==='invalid'?'triangle':'sine';osc.frequency.value=hz;
        gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(.075,start+.012);gain.gain.exponentialRampToValueAtTime(.0001,start+.19);
        osc.connect(gain);gain.connect(audio.destination);osc.start(start);osc.stop(start+.2);osc.onended=()=>{osc.disconnect();gain.disconnect()};
      }
    }catch{}
  }
  let region=-1,active=0,duck=1,eventId=0;
  const beds=[new Audio(),new Audio()], cue=new Audio(), fading=new WeakMap();
  beds.forEach(el=>{el.loop=true;el.volume=0});
  function fade(el,to,ms,after){
    cancelAnimationFrame(fading.get(el));const from=el.volume,start=performance.now();
    function step(now){
      const t=Math.min(1,(now-start)/ms);
      el.volume=from+(to-from)*t*t*(3-2*t);
      if(t<1)fading.set(el,requestAnimationFrame(step));else after?.();
    }
    fading.set(el,requestAnimationFrame(step));
  }
  function sync(){
    if(region<0||document.hidden||!prefs.sound)return;
    const bed=beds[active];if(bed.paused)bed.play().catch(()=>{});
  }
  function landscape(next){
    if(next===region){sync();return}
    const old=beds[active];region=next;active=1-active;
    fade(old,0,1250,()=>old.pause());
    if(next<0)return;
    const bed=beds[active];cancelAnimationFrame(fading.get(bed));bed.volume=0;
    bed.src='islands/score-'+next+'.ogg';sync();fade(bed,.49*duck,1450);
  }
  function accent(kind,target){
    if(!prefs.sound||document.hidden||target<0)return;
    const token=++eventId;
    duck=kind==='hint'?.63:.26;
    fade(beds[active],.49*duck,320);
    function release(){
      if(token!==eventId)return;
      duck=1;fade(beds[active],.49,1250);
    }
    function begin(){
      if(token!==eventId)return;
      cue.src='islands/'+kind+'-'+target+'.ogg';cue.volume=.73;
      cue.onended=cue.onerror=release;cue.play().catch(release);
    }
    if(!cue.paused)fade(cue,0,160,begin);else begin();
  }
  function passage(target){accent('threshold',target)}
  function silence(){
    eventId++;duck=1;
    for(const el of [...beds,cue]){cancelAnimationFrame(fading.get(el));el.pause();el.volume=0}
  }
  function resume(){sync();if(prefs.sound&&!document.hidden)fade(beds[active],.49*duck,700)}
  document.addEventListener('pointerdown',sync,{passive:true});
  document.addEventListener('visibilitychange',()=>document.hidden?silence():resume());
  function options(){
    dialog('Suoni e vibrazione');
    for(const [key,name] of [['sound','Suoni'],['haptics','Vibrazione']]){
      const btn=document.createElement('button');btn.className='preference';const paint=()=>{btn.textContent=name+' · '+(key==='sound'?(prefs[key]?'attivi':'spenti'):(prefs[key]?'attiva':'spenta'));btn.setAttribute('aria-pressed',String(prefs[key]))};paint();
      btn.onclick=()=>{prefs[key]=!prefs[key];try{localStorage.setItem('pip-feedback-v1',JSON.stringify(prefs))}catch{}if(key==="sound"){if(!prefs.sound)silence();else resume()}paint();if(prefs[key])play(key==='sound'?'select':'place')};$('panelBody').append(btn)
    }
    action('Fatto',closePanel);
  }
  return {play,options,passage,prepareSound,landscape};
})();

