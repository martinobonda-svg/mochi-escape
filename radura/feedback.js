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
  function passage(region){
    if(!prefs.sound)return;
    try{
      audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});
      const roots=[392,440,349.23,329.63,293.66,369.99];
      const phrases=[[0,4,7,9,7],[0,7,12,16,12],[0,3,7,14,12],[0,4,9,7,4],[0,3,5,10,7],[0,5,7,14,12]];
      for(const [i,interval] of phrases[region].entries()){
        const start=audio.currentTime+[.20,.95,1.77,3.10,3.76][i];
        const voice=audio.createOscillator(),gain=audio.createGain();
        voice.type=region===1||region===2?'sine':'triangle';
        voice.frequency.value=roots[region]*2**(interval/12);
        gain.gain.setValueAtTime(.0001,start);
        gain.gain.exponentialRampToValueAtTime(.045,start+.085);
        gain.gain.exponentialRampToValueAtTime(.0001,start+1.08);
        voice.connect(gain);gain.connect(audio.destination);
        voice.start(start);voice.stop(start+1.09);
        voice.onended=()=>{voice.disconnect();gain.disconnect()};
      }
    }catch{}
  }
  function options(){
    dialog('Suoni e vibrazione');
    for(const [key,name] of [['sound','Suoni'],['haptics','Vibrazione']]){
      const btn=document.createElement('button');btn.className='preference';const paint=()=>{btn.textContent=name+' · '+(key==='sound'?(prefs[key]?'attivi':'spenti'):(prefs[key]?'attiva':'spenta'));btn.setAttribute('aria-pressed',String(prefs[key]))};paint();
      btn.onclick=()=>{prefs[key]=!prefs[key];try{localStorage.setItem('pip-feedback-v1',JSON.stringify(prefs))}catch{}paint();if(prefs[key])play(key==='sound'?'select':'place')};$('panelBody').append(btn)
    }
    action('Fatto',closePanel);
  }
  return {play,options,passage,prepareSound};
})();

