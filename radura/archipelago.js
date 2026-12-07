'use strict';
const Archipelago=(()=>{
  const ns='http://www.w3.org/2000/svg',levels=Radura.levels;
  const regions=[];
  levels.forEach((level,i)=>{if(!i||levels[i-1].region!==level.region)regions.push({name:level.region,first:i,last:i,biome:level.biome});regions[regions.length-1].last=i});
  const at=i=>regions.findIndex(r=>i>=r.first&&i<=r.last);
  function el(parent,tag,attrs){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))if(v!=null)n.setAttribute(k,v);parent.append(n);return n}
  function path(g,d,fill,attrs={}){return el(g,'path',{d,fill,...attrs})}
  const bottomMargin=150;
  let lastLayout=null;
  function map(){
    const host=document.getElementById('trail'),scroll=host.parentElement,w=host.clientWidth,h=scroll.clientHeight;
    const stops=[...host.querySelectorAll('.stop')];if(!w||!h||!stops.length)return;
    if(lastLayout?.first===stops[0]&&lastLayout.w===w&&lastLayout.h===h)return;
    lastLayout={first:stops[0],w,h};
    const regionIndex=Number(host.dataset.region),{first,last}=regions[regionIndex];
    const spacing=178;
    const header=document.querySelector('.chapter-travel').getBoundingClientRect();
    const margin=Math.max(150,Math.ceil(header.bottom-scroll.getBoundingClientRect().top+102));
    const length=spacing*(last-first)+margin+bottomMargin;
    host.style.height=length+'px';
    const point=i=>({x:w*.5+Math.sin(i*1.18-.65)*Math.min(w*.225,126),y:margin+(last-i)*spacing});
    stops.forEach((btn,i)=>{const p=point(first+i);btn.style.left=p.x+'px';btn.style.top=p.y+'px'});
    host.querySelectorAll('.map-band,.map-gate,.travel-mist').forEach(n=>n.remove());

    // Everything that can be tapped or walked upon lives in the same native scroll surface.
    for(let high=last;high>=first;high-=5){
      const low=Math.max(first,high-4),top=point(high).y-spacing-18,height=point(low).y-top+90;
      const svg=el(host,'svg',{class:'map-band',width:w,height,viewBox:'0 0 '+w+' '+height,style:'top:'+top+'px','aria-hidden':true});
      const defs=el(svg,'defs',{}),stone='stone-'+high;
      const surface=el(defs,'linearGradient',{id:stone,x2:'60%',y2:'100%'});
      for(const [offset,color] of [[0,'#fff3ce'],[.55,'#e9d3ac'],[1,'#c6ae92']])el(surface,'stop',{offset,'stop-color':color});
      
      for(let i=high;i>=low;i--){
        const p=point(i),g=el(svg,'g',{transform:'translate('+p.x+' '+(p.y-top)+')','data-island':i}),region=at(i);
        if(i<last){const next=point(i+1);for(let j=9;j>=1;j--){
          const t=j/10,x=(next.x-p.x)*t*t*(3-2*t),y=-spacing*t;
          const tread=el(g,'g',{opacity:i<complete?1:i===complete?Math.pow(1-t,1.4):.045,transform:'translate('+x+' '+y+') rotate('+Math.sin(i*4+j)*3+')'});
          path(tread,'M-14-3Q-8-7 9-6L15-3 14 2Q3 6-10 5L-16 2Z','#978572');
          path(tread,'M-16-3Q-10-7 8-7L15-4Q12 0-9 1L-15 0Z','url(#'+stone+')');
        }}
        const iw=Math.min(w*(.54+.035*(i%3)),253),ih=iw*.66;
        const remaining=last-i;
        const island=region<regions.length-1&&remaining<=3?'crossing-'+region+'-'+(3-remaining):
          (remaining===0?'threshold-isle-':'isle-')+region;
        const hidden=i>complete;
        if(!hidden)el(g,'image',{href:'islands/'+island+'.webp',x:-iw/2,y:-ih*.59,width:iw,height:ih,transform:i%2?'scale(-1 1)':null});

      }
    }
    if(complete>=first && complete<=last && (complete<last || newIsland===complete)){
      const fog=document.createElement('div');fog.className='travel-mist';fog.ariaHidden='true';
      const edge=point(complete).y-42;
      fog.style.height=(edge+spacing)+'px';fog.style.top=-spacing+'px';host.append(fog);
      if(newIsland===complete && !matchMedia('(prefers-reduced-motion: reduce)').matches){
        fog.animate([{transform:'translateY('+spacing+'px)'},{transform:'translateY(0)'}],{duration:1250,easing:'ease-out'});
      }
      if(complete===last)fog.style.opacity='0';
      newIsland=null;
    }
    const home=document.getElementById('home'),sky=[...document.querySelectorAll('.atlas-sky')];
    sky.forEach((layer,i)=>layer.style.opacity=i===regionIndex?'1':'0');
    home.dataset.region=regionIndex;
    document.getElementById('chapter').textContent=regions[regionIndex].name+' · '+(first+1)+'–'+(last+1);
    for(const [id,delta] of [['previousGate',-1],['nextGate',1]]){
      const gate=document.getElementById(id),target=regionIndex+delta,dest=regions[target];
      gate.hidden=!dest||dest.first>complete;
      if(gate.hidden){gate.onclick=null;continue}
      const label=(delta<0?'Torna a ':'Vai a ')+dest.name;
      gate.setAttribute('aria-label',label);gate.title=label;gate.querySelector('img').src='islands/door-'+target+'.webp';
      gate.onclick=()=>travelRegion(target);
    }
    let air=home.querySelector('.map-air');if(!air){air=document.createElement('div');air.className='map-air';air.ariaHidden='true';home.querySelector('#mapVista').append(air)}
    air.replaceChildren();
    for(let i=0;i<14;i++){const m=document.createElement('i');m.style.cssText='left:'+((i*37)%100)+'%;animation-delay:-'+(i*.91)+'s;animation-duration:'+(5+i%5)+'s';air.append(m)}

  }

  function guide(){
    dialog('Atlante del viaggio');
    regions.forEach((r,i)=>{const b=document.createElement('button');b.className='atlas-row';b.disabled=r.first>complete;
      const image=document.createElement('img');image.alt='';image.src='islands/'+(b.disabled?'undiscovered':'isle-'+i)+'.webp';
      const text=document.createElement('span'),name=document.createElement('strong'),range=document.createElement('small');
      name.textContent=b.disabled?'Terra inesplorata':r.name;range.textContent='Livelli '+(r.first+1)+'\u2013'+(r.last+1);
      text.append(name,range);b.append(image,text);b.onclick=()=>{closePanel();if(i!==mapRegion)travelRegion(i)};document.getElementById('panelBody').append(b)});
    action('Chiudi',closePanel);
  }

  function advance(from,to,frameFor){
    const fox=to.querySelector('img');if(!fox||from===to||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    const scale=Number(to.style.getPropertyValue('--depth'))||1;
    const dx=(from.offsetLeft-to.offsetLeft)/scale,dy=(from.offsetTop-to.offsetTop)/scale;
    const frames=Array.from({length:13},(_,i)=>{const t=i/12,curve=t*t*(3-2*t);return {transform:'translate('+dx*(1-curve)+'px,'+(dy*(1-t)-(i%2?4:0))+'px) rotate('+(i%2?-2:0)+'deg)'}});
    const portrait=fox.src,heading=Math.abs(dx)>Math.abs(dy)*.36?3:4;
    const track=fox.animate(frames,{duration:820,easing:'ease-in-out'});
    function stride(){
      if(!fox.isConnected||track.playState==='finished'||track.playState==='idle'){fox.src=portrait;fox.style.scale='';return}
      const gait=Math.floor((track.currentTime||0)/39)%8;
      const src=frameFor(heading,gait,dx>0);if(fox.src!==src)fox.src=src;
      fox.style.scale=dx>0?'-1 1':'1';requestAnimationFrame(stride);
    }
    stride();
  }
  return {map,advance,guide,regions,at};
})();


