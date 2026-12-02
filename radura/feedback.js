'use strict';
const Feedback=(()=>{
  let prefs={sound:true,haptics:true},audio;
  try{Object.assign(prefs,JSON.parse(localStorage.getItem('pip-feedback-v1')||'{}'))}catch{}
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
    if(['win','lost','hint','assist'].includes(kind)){accent(kind,region);return}
    texture(kind);
  }
  // Short, cached foley variations share the same audio clock as the foot strike.
  const buffers=new Map();
  function texture(kind){
    if(!prefs.sound||document.hidden)return;prepareSound();if(!audio)return;
    const variant=Math.floor(Math.random()*4),key=kind+variant;
    let buffer=buffers.get(key);
    if(!buffer){
      const seconds=({snow:.22,leaves:.23,ground:.095,clear:.18,place:.09,invalid:.1,select:.047})[kind]||.09;
      const rate=audio.sampleRate;buffer=audio.createBuffer(1,Math.ceil(rate*seconds),rate);
      const data=buffer.getChannelData(0);let low=0,previous=0;
      for(let i=0;i<data.length;i++){
        const t=i/rate,x=t/seconds,noise=Math.random()*2-1;
        low+=.055*(noise-low);
        const heel=Math.sin(2*Math.PI*(98+variant*6)*t)*Math.exp(-t*48);
        let sample;
        if(kind==='leaves'){
          const crackle=(.12+.88*Math.max(0,Math.sin(t*143+variant)*Math.cos(t*82))**2);
          sample=(noise-previous)*crackle*.24*Math.sin(x*Math.PI)**.8+heel*.12;
        }else if(kind==='snow'){
          const pressure=Math.exp(-((x-.22)**2)/.018)+.57*Math.exp(-((x-.58)**2)/.032);
          sample=(low*1.25+noise*.095)*pressure+heel*.13;
        }else{
          const pitch=({ground:95,select:470,place:225,clear:300,invalid:127})[kind]||195;
          sample=(Math.sin(2*Math.PI*pitch*t)*.19+Math.sin(2*Math.PI*pitch*1.54*t)*.08+low*.25)*Math.exp(-x*5);
        }
        data[i]=sample*Math.min(1,t/.004,(seconds-t)/.012);
        previous=noise;
      }
      buffers.set(key,buffer);
    }
    const source=audio.createBufferSource(),gain=audio.createGain();source.buffer=buffer;
    gain.gain.value=({ground:.33,leaves:.54,snow:.52,select:.27,invalid:.4})[kind]||.52;
    source.connect(gain);gain.connect(audio.destination);source.onended=()=>{source.disconnect();gain.disconnect()};source.start();
  }

  let scene='home';
  let region=-1,active=0,duck=1,eventId=0;
  const beds=[new Audio(),new Audio()], cue=new Audio(), fading=new WeakMap();
  const variant=Array.from({length:6},(_,i)=>(i+2)%3);let passageVariant=-1;
  beds.forEach(el=>{el.volume=0;el.ontimeupdate=()=>{if(el===beds[active]&&region>=0&&!el.paused&&el.duration-el.currentTime<1.4)startBed(region)};el.onended=()=>{if(el===beds[active]&&region>=0)startBed(region)}});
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
  function landscape(next,place='home'){const same=scene===place;scene=place;if(same&&next===region){sync();return}startBed(next)}
  function startBed(next){
    const old=beds[active];region=next;active=1-active;
    fade(old,0,1250,()=>old.pause());
    if(next<0)return;
    const bed=beds[active];cancelAnimationFrame(fading.get(bed));bed.volume=0;
    variant[next]=(variant[next]+1)%3;bed.src='islands/'+(scene==='home'?'home':'score-'+next)+(variant[next]?'-'+variant[next]:'')+'.ogg';sync();fade(bed,.32*duck,1450);
  }
  function accent(kind,target){
    if(!prefs.sound||document.hidden||target<0)return;
    const token=++eventId;
    duck=kind==='hint'?.63:.26;
    fade(beds[active],.32*duck,320);
    function release(){
      if(token!==eventId)return;
      duck=1;fade(beds[active],.32,1250);
    }
    function begin(){
      if(token!==eventId)return;
      const v=kind==='threshold'?(passageVariant=(passageVariant+1)%3):0;cue.src='islands/'+kind+'-'+target+(v?'-'+v:'')+'.ogg';cue.volume=.48;
      cue.onended=cue.onerror=release;cue.play().catch(release);
    }
    if(!cue.paused)fade(cue,0,160,begin);else begin();
  }
  function passage(target){accent('threshold',target)}
  function silence(){
    eventId++;duck=1;
    for(const el of [...beds,cue]){cancelAnimationFrame(fading.get(el));el.pause();el.volume=0}
  }
  function resume(){sync();if(prefs.sound&&!document.hidden)fade(beds[active],.32*duck,700)}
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
  function step(surface){texture(surface||'ground')}
  document.addEventListener('click',e=>{if(e.target.closest?.('button:not(.cell):not(.piece)'))play('select')},true);
  return {play,step,options,passage,prepareSound,landscape};
})();

