'use strict';
const Feedback=(()=>{
  let prefs={sound:true,haptics:true,music:.38,habitat:.29},audio;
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
  const playlists=[["Enchanted Valley", "The Forest and the Trees", "Village Consort"], ["Frost Waltz", "Skye Cuillin", "Feather Waltz"], ["Dreamy Flashback", "Moonlight Hall", "Enchanted Journey"], ["Cattails", "Errigal", "Thatched Villagers"], ["Folk Round", "Mystery Bazaar", "The Path of the Goblin King"], ["Easy Lemon", "Montauk Point", "Clear Air"], ["Ascending the Vale", "Windswept", "Midsummer Sky"]];
  const cursors=playlists.map(()=>({variant:0,time:0}));
  let currentList=-1,passageVariant=-1;
  beds.forEach(el=>{
    const advance=()=>{if(el===beds[active]&&currentList>=0&&prefs.sound&&!document.hidden)startBed(currentList,true)};
    el.ontimeupdate=()=>{if(!el.paused&&el.duration-el.currentTime<1.4)advance()};
    el.onended=advance;
  });
  function fade(el,to,ms,after){
    cancelAnimationFrame(fading.get(el));const from=el.volume,start=performance.now();
    function step(now){
      const t=Math.max(0,Math.min(1,(now-start)/ms));
      el.volume=Math.max(0,Math.min(1,from+(to-from)*t*t*(3-2*t)));
      if(t<1)fading.set(el,requestAnimationFrame(step));else after?.();
    }
    fading.set(el,requestAnimationFrame(step));
  }
  const winds=[new Audio(),new Audio()];winds.forEach(el=>{el.loop=true});
  let windSlot=0,windWorld=-1,inside=false;
  const musicVolume=()=>.52*prefs.music;
  const windVolume=()=>.12*prefs.habitat*(windWorld===5 ? .32 : 1)*(inside?.38:1)*(.68+.32*duck);
  function blendWorld(next,interior=false){
    inside=interior;
    if(next!==windWorld){
      const old=winds[windSlot];fade(old,0,1800,()=>old.pause());
      windWorld=next;windSlot=1-windSlot;
      const wind=winds[windSlot];cancelAnimationFrame(fading.get(wind));wind.volume=0;
      if(next<0){wind.pause();return}
      wind.src='islands/habitat-'+next+'.ogg';
    }
    if(next>=0&&prefs.sound&&!document.hidden)fade(winds[windSlot],windVolume(),1600);
  }
  // Three paired plucks and a sustained resolution at the logo reveal.
  let entrance=!!document.getElementById('mochiEntrance');
  if(entrance){
    window.addEventListener('forestShown',()=>{entrance=false;resume()},{once:true});
    const splash=document.getElementById('mochiEntrance');
    function signature(){
      if(!prefs.sound||!prefs.music||document.hidden||!entrance)return;
      prepareSound();if(!audio||audio.state!=='running')return;
      const start=audio.currentTime+.12;
      for(const [offset,key] of [[0,50],[.12,69],[.52,74],[.92,78],[1.55,64],[1.96,69],[2.5,55],[2.56,71],[3,69],[3.56,62],[3.6,74]]){
        for(const harmonic of [1,2,3.01]){
          const tone=audio.createOscillator(),gain=audio.createGain(),t=start+offset;
          tone.frequency.value=440*2**((key-69)/12)*harmonic;
          const level=.12*prefs.music/(harmonic*harmonic);
          gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(level,t+.026);
          gain.gain.exponentialRampToValueAtTime(.00001,t+2.2/harmonic);
          tone.connect(gain).connect(audio.destination);tone.start(t);tone.stop(t+2.25);
        }
      }
    }
    const playLogo=()=>{
      if(!splash.classList.contains('ready'))return;
      observer.disconnect();
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        prepareSound();
        audio?.resume().then(signature).catch(()=>{});
      }
    };
    const observer=new MutationObserver(playLogo);observer.observe(splash,{attributes:true});playLogo();
  }
  function sync(){
    if(entrance)return;
    if(region<0||document.hidden||!prefs.sound)return;
    const bed=beds[active];if(bed.paused)bed.play().catch(()=>{});
    const wind=winds[windSlot];if(windWorld>=0&&wind.paused)wind.play().catch(()=>{});
  }
  function landscape(next,place='home'){
    region=next;scene=place;blendWorld(next,place==='room');
    const list=next<0?-1:place!=='level'?6:next;
    if(list===currentList){sync();return}
    startBed(list,false);
  }
  function startBed(list,advance){
    const old=beds[active];
    if(currentList>=0&&Number.isFinite(old.duration))cursors[currentList].time=old.currentTime;
    currentList=list;active=1-active;fade(old,0,1100,()=>old.pause());
    if(list<0)return;
    const cursor=cursors[list];
    if(advance){cursor.variant=(cursor.variant+1)%playlists[list].length;cursor.time=0}
    const bed=beds[active];cancelAnimationFrame(fading.get(bed));bed.volume=0;
    bed.onloadedmetadata=()=>{
      if(bed!==beds[active]||currentList!==list)return;
      if(cursor.time>0&&cursor.time<bed.duration-1.6)bed.currentTime=cursor.time;
    };
    bed.src='islands/'+(list===6?'home':'score-'+list)+(cursor.variant?'-'+cursor.variant:'')+'.ogg';
    sync();fade(bed,musicVolume()*duck,1350);
  }
  function accent(kind,target){
    if(!prefs.sound||document.hidden||target<0)return;
    const token=++eventId;
    duck=kind==='hint'?.63:.26;
    fade(beds[active],musicVolume()*duck,320);fade(winds[windSlot],windVolume(),400);
    function release(){
      if(token!==eventId)return;
      duck=1;fade(beds[active],musicVolume(),1250);fade(winds[windSlot],windVolume(),1000);
    }
    function begin(){
      if(token!==eventId)return;
      const v=kind==='threshold'?(passageVariant=(passageVariant+1)%3):0;cue.src='islands/'+kind+'-'+target+(v?'-'+v:'')+'.ogg';cue.volume=musicVolume()*.82;
      cue.onended=cue.onerror=release;cue.play().catch(release);
    }
    if(!cue.paused)fade(cue,0,160,begin);else begin();
  }
  function passage(target){blendWorld(target);sync();accent('threshold',target)}
  function silence(){
    eventId++;duck=1;
    for(const el of [...beds,...winds,cue]){cancelAnimationFrame(fading.get(el));el.pause();el.volume=0}
  }
  function resume(){sync();if(prefs.sound&&!document.hidden)fade(winds[windSlot],windVolume(),700);if(prefs.sound&&!document.hidden)fade(beds[active],musicVolume()*duck,700)}
  document.addEventListener('pointerdown',sync,{passive:true});
  document.addEventListener('visibilitychange',()=>document.hidden?silence():resume());
  function options(){
    dialog('Suoni e vibrazione');
    for(const [key,name] of [['sound','Suoni'],['haptics','Vibrazione']]){
      const btn=document.createElement('button');btn.className='preference';const paint=()=>{btn.textContent=name+' · '+(key==='sound'?(prefs[key]?'attivi':'spenti'):(prefs[key]?'attiva':'spenta'));btn.setAttribute('aria-pressed',String(prefs[key]))};paint();
      btn.onclick=()=>{prefs[key]=!prefs[key];try{localStorage.setItem('pip-feedback-v1',JSON.stringify(prefs))}catch{}if(key==="sound"){if(!prefs.sound)silence();else resume()}paint();if(prefs[key])play(key==='sound'?'select':'place')};$('panelBody').append(btn)
    }
    for(const [key,caption] of [['music','Musica'],['habitat','Suoni del paesaggio']]){
      const label=document.createElement('label'),volume=document.createElement('input');
      label.textContent=caption;volume.type='range';volume.min=0;volume.max=100;volume.value=Math.round(prefs[key]*100);
      volume.style.width='100%';label.append(volume);$('panelBody').append(label);
      volume.oninput=()=>{
        prefs[key]=Number(volume.value)/100;if(!prefs.sound)return;
        if(key==='music')fade(beds[active],musicVolume()*duck,80);else fade(winds[windSlot],windVolume(),80);
      };
      volume.onchange=()=>{try{localStorage.setItem('pip-feedback-v1',JSON.stringify(prefs))}catch{}};
    }
    action('Crediti musicali',()=>{
      dialog('Musiche del viaggio');
      const text=document.createElement('div');text.style.cssText='max-height:46dvh;overflow:auto;text-align:left;font-size:.88em';
      text.textContent='Kevin MacLeod (incompetech.com) · Creative Commons Attribuzione 4.0 · creativecommons.org/licenses/by/4.0/. Brani convertiti in Ogg, con volume adattato ed estratti per gli eventi.';
      const places=['Bosco','Neve','Stelle','Aceri','Braci','Laguna','Home'];
      playlists.forEach((titles,i)=>{const line=document.createElement('p');line.textContent=places[i]+' · '+titles.join(' / ');text.append(line)});
      $('panelBody').append(text);action('Indietro',options);
    });
    action('Fatto',closePanel);
  }
  function step(surface){texture(surface||'ground')}
  document.addEventListener('click',e=>{if(e.target.closest?.('button:not(.cell):not(.piece)'))play('select')},true);
  return {play,step,options,passage,prepareSound,landscape};
})();

